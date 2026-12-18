// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Base64.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/// @dev Interface minimale pour importer les GIFs depuis les anciens contrats de stockage (V1/V2).
interface IPreviousInsectStorage {
    function getInsectImage(bytes32 insectKeyHash) external view returns (string memory);
}

/**
 * InsectImageStorageV3
 *
 * Architecture:
 *   imageHash     -> GIF base64 chunks  (content-addressed, shared between insect keys)
 *   insectKeyHash -> { imageHash, attrsFragment, lore, identity }
 *
 * New vs V2:
 *   - Images stored once by GIF content hash (multiple keys can share same GIF)
 *   - Public getters: getInsectAttrs, getInsectLore, getInsectIdentity
 *   - generateTokenURI signature matches IInsectImageStorage in AdhesionRescoe exactly
 *
 * Roles:
 *   owner    = association vault (setUploader, transferOwnership)
 *   uploader = RELAYER_PK wallet (uploadImageChunk, finalizeImage, registerInsect)
 */
interface ICatalogueFiles {
 function readFile(bytes32 file) external view returns(bytes memory);
 function fileSize(bytes32 file) external view returns(uint256);
}

contract CatalogueStorage is Ownable {
    ICatalogueFiles public immutable files;
    mapping(bytes32 => bool) public fromFile;
    function attachGIF(bytes32 digest) external onlyUploader {
        require(!_imageFinalized[digest]);
        uint size = files.fileSize(digest);
        require(size > 22 && size <= 350000);
        bytes memory image = files.readFile(digest);
        require(bytes22(image) == bytes22("data:image/gif;base64,") && keccak256(image)==digest);
        fromFile[digest]=true;
        _imageFinalized[digest]=true;
        emit ImageFinalized(digest, 0);
    }
    using Strings for uint256;
    using Strings for uint8;

    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------

    address public uploader;

    /// @notice Texte inséré entre la bio et l'année dans la description du token.
    ///         Modifiable via setDescriptionSuffix() sans redéploiement.
    string public descriptionSuffix = unicode" — Adhérent ResCoe";

    // Image store: imageHash -> chunks
    mapping(bytes32 => string[]) private _imageChunks;
    mapping(bytes32 => bool)     private _imageFinalized;

    // Insect identity (stored separately for O(1) lookup)
    struct InsectIdentity {
        string insectKey;    // "FirixPrime"
        string displayName;  // "FirixPrime | Firix"
        string family;       // "Firix"
    }

    // Per-insect data indexed by keccak256(insectKey)
    struct InsectData {
        bytes32        imageHash;
        string         attrsFragment;
        string         lore;
        InsectIdentity identity;
        bool           exists;
    }

    mapping(bytes32 => InsectData) private _insects;

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event UploaderUpdated(address indexed prev, address indexed next);
    event ImageFinalized(bytes32 indexed imageHash, uint256 chunkCount);
    event InsectRegistered(string indexed insectKey, bytes32 indexed insectKeyHash, bytes32 imageHash);

    // -------------------------------------------------------------------------
    // Modifiers
    // -------------------------------------------------------------------------

    modifier onlyUploader() {
        require(msg.sender == uploader || msg.sender == owner(), "V3: not uploader");
        _;
    }

    // -------------------------------------------------------------------------
    // Constructor
    // -------------------------------------------------------------------------

    constructor(address initialOwner, address archive) {
        require(block.chainid==31337 || block.chainid==84532);
        require(archive.code.length>0);
        files=ICatalogueFiles(archive);
        require(initialOwner != address(0), "V3: zero owner");
        transferOwnership(initialOwner);
    }

    // -------------------------------------------------------------------------
    // Admin
    // -------------------------------------------------------------------------

    function setUploader(address _uploader) external onlyOwner {
        emit UploaderUpdated(uploader, _uploader);
        uploader = _uploader;
    }

    /// @notice Modifie le suffixe de description sans redéployer.
    ///         Ex : " — Adhérent ResCoe" (défaut) | "" pour description = bio + année seulement.
    function setDescriptionSuffix(string calldata _suffix) external onlyOwner {
        descriptionSuffix = _suffix;
    }

    // =========================================================================
    // IMAGE STORE  (content-addressed)
    // =========================================================================

    function uploadImageChunk(bytes32 imageHash, string calldata chunk) external onlyUploader {
        require(!_imageFinalized[imageHash], "V3: already finalized");
        _imageChunks[imageHash].push(chunk);
    }

    function finalizeImage(bytes32 imageHash) external onlyUploader {
        require(_imageChunks[imageHash].length > 0, "V3: no chunks");
        require(!_imageFinalized[imageHash], "V3: already finalized");
        _imageFinalized[imageHash] = true;
        require(keccak256(bytes(getImage(imageHash))) == imageHash, "Invalid GIF digest");
        emit ImageFinalized(imageHash, _imageChunks[imageHash].length);
    }

    function hasImage(bytes32 imageHash) external view returns (bool) {
        return _imageFinalized[imageHash];
    }

    function getImage(bytes32 imageHash) public view returns (string memory) {
        require(_imageFinalized[imageHash], "V3: not finalized");
        if(fromFile[imageHash])return string(files.readFile(imageHash));
        string[] storage chunks = _imageChunks[imageHash];
        if (chunks.length == 1) return chunks[0];
        bytes memory result;
        for (uint256 i = 0; i < chunks.length; i++) {
            result = abi.encodePacked(result, bytes(chunks[i]));
        }
        return string(result);
    }

    function getImageChunkCount(bytes32 imageHash) external view returns (uint256) {
        return _imageChunks[imageHash].length;
    }

    // =========================================================================
    // INSECT REGISTRY
    // =========================================================================

    function registerInsect(
        string calldata insectKey,
        string calldata displayName,
        string calldata family,
        bytes32         imageHash,
        string calldata attrsFragment,
        string calldata lore
    ) external onlyUploader {
        require(_imageFinalized[imageHash], "V3: image not finalized");
        bytes32 h = keccak256(abi.encodePacked(insectKey));
        require(!_insects[h].exists, "V3: already registered");
        _insects[h] = InsectData({
            imageHash:     imageHash,
            attrsFragment: attrsFragment,
            lore:          lore,
            identity:      InsectIdentity(insectKey, displayName, family),
            exists:        true
        });
        emit InsectRegistered(insectKey, h, imageHash);
    }

    // -------------------------------------------------------------------------
    // Public getters (new in V3)
    // -------------------------------------------------------------------------

    function isInsectRegistered(string calldata insectKey) external view returns (bool) {
        return _insects[keccak256(abi.encodePacked(insectKey))].exists;
    }

    function getInsectAttrs(bytes32 insectKeyHash) external view returns (string memory) {
        return _insects[insectKeyHash].attrsFragment;
    }

    function getInsectLore(bytes32 insectKeyHash) external view returns (string memory) {
        return _insects[insectKeyHash].lore;
    }

    function getInsectIdentity(bytes32 insectKeyHash) external view returns (
        string memory insectKey,
        string memory displayName,
        string memory family
    ) {
        InsectIdentity storage id = _insects[insectKeyHash].identity;
        return (id.insectKey, id.displayName, id.family);
    }

    function getInsectImageHash(bytes32 insectKeyHash) external view returns (bytes32) {
        return _insects[insectKeyHash].imageHash;
    }

    // -------------------------------------------------------------------------
    // V2 compatibility
    // -------------------------------------------------------------------------

    function getInsectImage(bytes32 insectKeyHash) external view returns (string memory) {
        bytes32 imgHash = _insects[insectKeyHash].imageHash;
        if (imgHash == bytes32(0) || !_imageFinalized[imgHash]) return "";
        return getImage(imgHash);
    }

    function hasInsectImage(string calldata insectKey) external view returns (bool) {
        return _insects[keccak256(abi.encodePacked(insectKey))].exists;
    }

    // =========================================================================
    // generateTokenURI
    // Signature matches IInsectImageStorage in AdhesionRescoe exactly.
    // =========================================================================

    function generateTokenURI(
        bytes32 keyHash,
        string memory family,
        string memory ownerName,
        string memory ownerBio,
        string memory tokenLore,
        uint8  role,
        bool   isAnnual,
        bool   autoEvolve,
        uint8  level
    ) external view returns (string memory) {

        InsectData storage insect = _insects[keyHash];

        // Image
        string memory image = "";
        if (insect.imageHash != bytes32(0) && _imageFinalized[insect.imageHash]) {
            image = getImage(insect.imageHash);
        }

        // Family: prefer V3 registry, fall back to AdhesionRescoe param
        string memory familyOut = bytes(insect.identity.family).length > 0
            ? insect.identity.family : family;

        // Lore: prefer V3 registry, fall back to AdhesionRescoe param
        string memory loreOut = bytes(insect.lore).length > 0
            ? insect.lore : tokenLore;

        // Static attrs from V3 registry
        string memory staticAttrs = bytes(insect.attrsFragment).length > 0
            ? insect.attrsFragment
            : string(abi.encodePacked('{"trait_type":"Famille","value":"', familyOut, '"}'));

        // Live attrs (dynamic per-token) — loreOut passé pour l'afficher en attribut
        string memory liveAttrs = _liveAttrs(ownerName, ownerBio, loreOut, role, level, isAnnual, autoEvolve);

        // Année courante (change automatiquement chaque année — c'est voulu)
        uint256 daysUTC = block.timestamp / 1 days;
        uint256 year = 1970 + daysUTC / 365;
        while (daysUTC < (year - 1970) * 365 + (year - 1) / 4 - (year - 1) / 100 + (year - 1) / 400 - 477) {
            year--;
        }
        string memory currentYear = year.toString();

        // ownerName = nom saisi lors de l'adhesion (mis a jour via setNameAndBio)
        // ownerBio  = biographie saisie (dynamique, reflete les mises a jour)
        // description = bio + descriptionSuffix + année (ex: "Jean Dupont — Adhérent ResCoe 2026.")
        bytes memory json = abi.encodePacked(
            '{"name":"', _escapeJson(ownerName), '",',
            '"description":"', _escapeJson(ownerBio), _escapeJson(descriptionSuffix), ' ', currentYear, '.",',
            '"image":"', image, '",',
            '"family":"', familyOut, '",',
            '"attributes":[', staticAttrs, ',', liveAttrs, ']}'
        );

        return string(abi.encodePacked("data:application/json;base64,", Base64.encode(json)));
    }

    // -------------------------------------------------------------------------
    // Internal helpers
    // -------------------------------------------------------------------------

    function _liveAttrs(
        string memory ownerName,
        string memory ownerBio,
        string memory lore,
        uint8  role,
        uint8  level,
        bool   isAnnual,
        bool   autoEvolve
    ) internal pure returns (string memory) {
        // Lore ajouté comme attribut visible sur les marketplaces (conditionnel : absent si vide)
        string memory lorePart = bytes(lore).length > 0
            ? string(abi.encodePacked(',{"trait_type":"Lore","value":"', _escapeJson(lore), '"}'))
            : "";
        return string(abi.encodePacked(
            '{"trait_type":"Niveau","value":', uint256(level).toString(), '},',
            '{"trait_type":"Proprietaire","value":"', _escapeJson(ownerName), '"},',
            '{"trait_type":"Role","value":"', _roleStr(role), '"},',
            '{"trait_type":"Adhesion","value":"', isAnnual ? "Annuel" : "Essai", '"},',
            '{"trait_type":"Auto Evolve","value":"', autoEvolve ? "Oui" : "Non", '"},',
            '{"trait_type":"Bio","value":"', _escapeJson(ownerBio), '"}'
            , lorePart
        ));
    }

    // Same role IDs as authContext, the member API and the season form.
    function _roleStr(uint8 role) internal pure returns (string memory) {
        if (role == 0) return "Artiste";
        if (role == 1) return "Poete";
        if (role == 2) return "Contributeur";
        if (role == 3) return "Stagiaire";
        return "Membre";
    }

    // =========================================================================
    // IMPORT DEPUIS ANCIEN STORAGE (évite de re-uploader les GIFs)
    // =========================================================================

    /// @notice Importe un insecte depuis un ancien contrat de stockage (V1/V2).
    ///         Le GIF est lu on-chain depuis previousStorage.getInsectImage() et
    ///         re-stocké ici par hash de contenu. Aucun re-upload nécessaire.
    ///         Les attrsFragment et lore sont fournis par l'appelant (peut exclure Sprite, etc.)
    function importFromStorage(
        address previousStorage,
        string calldata insectKey,
        string calldata displayName,
        string calldata family,
        string calldata attrsFragment,
        string calldata lore
    ) external onlyUploader {
        require(previousStorage != address(0), "V3: zero address");
        bytes32 h = keccak256(abi.encodePacked(insectKey));
        require(!_insects[h].exists, "V3: already registered");

        string memory image = IPreviousInsectStorage(previousStorage).getInsectImage(h);
        require(bytes(image).length > 0, "V3: no image in previous storage");

        bytes32 imageHash = keccak256(bytes(image));
        if (!_imageFinalized[imageHash]) {
            _imageChunks[imageHash].push(image);
            _imageFinalized[imageHash] = true;
            emit ImageFinalized(imageHash, 1);
        }

        _insects[h] = InsectData({
            imageHash:     imageHash,
            attrsFragment: attrsFragment,
            lore:          lore,
            identity:      InsectIdentity(insectKey, displayName, family),
            exists:        true
        });
        emit InsectRegistered(insectKey, h, imageHash);
    }

    // =========================================================================
    // MISE À JOUR MÉTADONNÉES SANS REDÉPLOIEMENT
    // =========================================================================

    /// @notice Met à jour les métadonnées d'un insecte déjà enregistré
    ///         sans toucher à son image. Passer une chaîne vide = pas de changement.
    function updateInsectMeta(
        string calldata insectKey,
        string calldata attrsFragment,
        string calldata lore,
        string calldata displayName,
        string calldata family
    ) external onlyUploader {
        bytes32 h = keccak256(abi.encodePacked(insectKey));
        require(_insects[h].exists, "V3: not registered");
        InsectData storage insect = _insects[h];
        if (bytes(attrsFragment).length > 0) insect.attrsFragment  = attrsFragment;
        if (bytes(lore).length        > 0) insect.lore            = lore;
        if (bytes(displayName).length > 0) insect.identity.displayName = displayName;
        if (bytes(family).length      > 0) insect.identity.family  = family;
    }

    // -------------------------------------------------------------------------
    // Minimal JSON escaping for user-provided strings (bio, lore)
    function _escapeJson(string memory s) internal pure returns (string memory) {
        bytes memory b = bytes(s);
        bytes memory out;
        for (uint256 i = 0; i < b.length; i++) {
            if (b[i] == '"')  { out = abi.encodePacked(out, bytes('\\"')); }
            else if (b[i] == '\\') { out = abi.encodePacked(out, bytes('\\\\')); }
            else if (b[i] == '\n') { out = abi.encodePacked(out, bytes('\\n')); }
            else if (b[i] == '\r') { out = abi.encodePacked(out, bytes('\\r')); }
            else if (uint8(b[i]) < 32) { out = abi.encodePacked(out, " "); }
            else { out = abi.encodePacked(out, b[i]); }
        }
        return string(out);
    }
}
