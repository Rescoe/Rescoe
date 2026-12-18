// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "./IReward.sol";

/**
 * @dev Interface minimale vers InsectImageStorage — évite d'importer le contrat entier.
 *
 * Interface 9 paramètres — bio dans description, lore per-token pour les œufs.
 */
interface IInsectImageStorage {
    function isInsectRegistered(string calldata key) external view returns(bool);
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
    ) external view returns (string memory);
}

contract AdhesionRescoe is ERC721, Ownable, IReward, ReentrancyGuard {

    // ─── Custom Errors ─────────────────────────────────────────────────────
    error ZeroAddress();
    error ZeroOwner();
    error InvalidRecipient();
    error Unauthorized();
    error OnlyManager();
    error OnlyRelayer();
    error InsufficientFunds();
    // WrongPrice supprimée (remplacée par InsufficientFunds dans renewMembership)
    error NoETH();
    error TransferFailed();
    error UserNotMember();
    error TokenNotExist();
    error NotForSale();
    error AlreadyLocked();
    error MembershipActive();
    error MaxLevelReached();
    error NotReady();
    error LockedInsect();
    error MaxMintsReached();
    error TrialCannotBeAuto();
    error AutoEvolveDisabled();
    error EvolvePricesNotSet();
    error RelayerShouldNotPay();
    error NonIncreasingPrices();
    error ExpectThreePrices();
    error DifferentParents();
    error NeedMaxLevel();
    error NeedOneYear();
    error NotEnoughPoints();
    error TooManyPerYear();
    error NotAnEgg();
    error EggNotReady();
    error EggAlreadyHatched();
    error ArraysMismatch();
    error MaxBatch();
    error EmptyInsectKey();
    error InvalidRole();
    error DenominatorZero();
    error InvalidPrice();
    error ZeroPoints();
    error InsectStorageNotSet();
    error InvalidTokenId();
    error MaxMintsConfig();
    error OwnerUpdateOnly();
    error EggNotTransferable();
    // ───────────────────────────────────────────────────────────────────────

    // ResCoellectionManager = SEUL autorisé à updater points
    address public rescoeManager;

    using Counters for Counters.Counter;
    Counters.Counter private _tokenIdCounter;

    // Basis points pour la répartition des flux (100 000 total)
    // Modifiables via setFeeBasisPoints() — owner only, somme obligatoire = 100 000
    // Valeurs par défaut : relayer 5.882%, artiste 1.990%, asso 92.128%
    uint256 public relayerBP = 5882;
    uint256 public artistBP  = 1990;
    uint256 public assocBP   = 92128;
    uint256 public constant FEE_DENOMINATOR = 100_000;

    event FeeBasisPointsUpdated(uint256 relayerBP, uint256 artistBP, uint256 assocBP);

    address public artist;  // artiste graphiste
    address public relayer; // relayer de l'asso

    uint256 public constant pointsToAdd = 15;
    uint256 public mintPrice = 0.0058 ether;
    uint256 public constant trialPrice = 0.0046 ether;
    uint256 public constant autoPrice = 0.0077 ether;
    function annualPrice() external view returns(uint256) { return mintPrice; }
    mapping(uint256 => bool) public paid;

    // ✅ Max mints par an configurable (défaut 2)
    uint8 public maxMintsPerYear = 2;

    // STRUCTURES
    struct Member {
        uint256 role;
        bool exists;
        uint256 mintTimestamp;
        bool isForSale;
    }

    struct MembershipInfo {
        uint8 level;           // 0,1,2,3
        bool autoEvolve;
        uint256 startTimestamp;
        uint256 expirationTimestamp;
        uint256 totalYears;
        bool locked;
        bool isEgg;           // true = œuf
        bool isAnnual;        // type d'adhésion
    }

    // MAPPINGS ESSENTIELS
    uint256[] public baseEvolvePrice; // price per level (wei)

    mapping(address => Member) public members;
    mapping(uint256 => address[]) private membersByRole;
    mapping(uint256 => uint256) private _tokenPrices;
    mapping(uint256 => bool) private _tokenForSale;
    mapping(uint256 => uint8) private _tokenRoles;
    mapping(uint256 => uint256) private _mintTimestamps;
    mapping(address => string) private _names;
    mapping(address => string) private _biographies;
    mapping(address => uint256) public rewardPoints;

    mapping(address => mapping(uint256 => uint8)) public mintsPerYear;
    mapping(uint256 => MembershipInfo) public membershipInfo;

    // ─── Index O(1) : tokens détenus par adresse ────────────────────────────
    // Mis à jour dans _afterTokenTransfer (mint / transfer / burn).
    // getTokensByOwner() retourne directement le tableau — plus de boucle.
    mapping(address => uint256[]) private _ownedTokens;
    mapping(uint256 => uint256)   private _tokenOwnerIndex;
    bool private _eggSaleActive; // flag : autoriser le transfert d'un œuf dans buyNFT

    // ─── ON-CHAIN NFT ────────────────────────────────────────────────────────
    //
    // Les images sont stockées dans InsectImageStorage (contrat séparé).
    // Chaque mint ne stocke que 3 strings légères (clé, nom, famille).
    // tokenURI() appelle InsectImageStorage.generateTokenURI() — 100% on-chain.
    //
    // Gas :
    //   - setInsectImage (1 fois / insecte)  : ~22-34M gas sur InsectImageStorage
    //   - safeMint (par mint)                : ~350K gas (vs ~50M avant)
    //
    // Référence vers le contrat de stockage d'images
    address public insectStorage;
    // Par token (actif)
    mapping(uint256 => bytes32) private _tokenInsectKey;    // keccak256(insectKey) — jamais supprimé (historique)
    mapping(uint256 => string)  private _tokenDisplayName;  // nom d'affichage
    mapping(uint256 => string)  private _tokenFamily;       // famille
    mapping(uint256 => string)  private _tokenLore;         // lore per-token (œufs)

    // ─── Historique d'évolution & reproduction (100 % on-chain) ─────────────
    //
    // Évolution in-place : le tokenId ne change pas. À chaque evolve(),
    // l'état (insectKey, level, timestamp) est archivé dans evolutionHistory[tokenId].
    //
    // Éclosion : hatchEgg() crée un NOUVEAU token insecte. L'œuf reste
    // comme artefact. hatchedFromEgg[newId] = eggId trace la filiation.
    //
    // Reproduction : les deux parents géniteurs sont stockés sur l'œuf.
    //   reproductionParents[eggId] = [parentA, parentB]
    //
    // Pour reconstruire l'arbre complet d'un token (off-chain) :
    //   1. Lire evolutionHistory[tokenId] → toutes les formes passées
    //   2. Si hatchedFromEgg[tokenId] != 0 → récupérer l'œuf d'origine
    //   3. reproductionParents[eggId] → géniteurs ; récursion sur chacun
    //
    // _tokenInsectKey n'est JAMAIS supprimé → clé lisible même après burn.

    /// @notice Snapshot archivé à chaque évolution (état AVANT la mise à jour).
    struct EvolutionSnapshot {
        bytes32 insectKeyHash; // insecte avant évolution
        uint64  timestamp;     // horodatage de l'évolution
        uint8   fromLevel;     // niveau avant évolution
    }
    mapping(uint256 => EvolutionSnapshot[]) public evolutionHistory;

    /// @notice Pour les insectes éclos : ID de l'œuf d'origine. 0 = issu d'une adhésion.
    mapping(uint256 => uint256) public hatchedFromEgg;

    /// @notice Verrou anti double-éclosion (l'œuf reste, donc on mémorise qu'il a éclos).
    mapping(uint256 => bool) private _eggHatched;

    /// @notice Pour les œufs : les deux parents géniteurs. [0,0] si pas un œuf.
    mapping(uint256 => uint256[2]) public reproductionParents;

    /// @notice Nonce de mint par adresse — incrémenté à chaque safeMint initial.
    ///         Sert à dériver une graine déterministe non-rejouable pour la sélection d'insecte.
    mapping(address => uint256) public mintNonce;

    // ─────────────────────────────────────────────────────────────────────────

    uint8 public constant MAX_LEVEL = 3;
    uint256 public constant REPRODUCE_POINTS_COST = 100;
    uint256 public constant BURN_POINTS_REWARD = 10;

    // Durées (dev / test, annualDuration passera à 365 days en prod)
    uint256 public annualDuration = 365 days;
    uint256[4] public levelDurations = [
        30 days,   // LVL0
        60 days,   // LVL1
        90 days,   // LVL2
        185 days   // LVL3
    ];

    // Facteur de prix pour le lock (par défaut 1/2 du mintPrice)
    uint256 public lockPriceFactorNum = 1;
    uint256 public lockPriceFactorDen = 2;

    // EVENTS
    event EggHatched(uint256 indexed tokenId, address indexed owner);
    event MaxMintsPerYearChanged(uint8 newMax);
    event RewardsAdded(address indexed user, uint256 amount);
    event RewardsDeducted(address indexed user, uint256 amount);
    event NFTMinted(address indexed recipient, uint256 indexed tokenId);
    event MultipleNFTsMinted(address[] members, uint256[] tokenIds);
    event LevelEvolved(uint256 indexed tokenId, uint8 newLevel);
    event MembershipRenewed(uint256 indexed tokenId, address indexed owner, bool isEvolve);
    event NFTListedForSale(uint256 indexed tokenId, uint256 price);
    event TokenBurned(uint256 indexed tokenId, address indexed owner);
    event NFTSold(uint256 indexed tokenId, address indexed buyer, uint256 price);
    event MintPriceChanged(uint256 newPrice);
    event MintRelayerUpdated(address indexed oldRelayer, address indexed newRelayer);
    /// @notice Émis à chaque mint initial — graine déterministe auditable.
    // MintSeeded event retiré — mintNonce est public, seed calculable off-chain :
    // keccak256(abi.encodePacked(user, mintNonce[user]))
    event ArtistUpdated(address indexed oldArtist, address indexed newArtist);
    event RescoeManagerUpdated(address indexed oldManager, address indexed newManager);
    event InsectStorageUpdated(address indexed oldStorage, address indexed newStorage);

    /**
     * @param initialOwner   Owner du contrat (multisig recommandé)
     * @param _artist        Adresse artiste pour royalties (address(0) = asso reçoit tout)
     * @param _insectStorage Adresse InsectImageStorage déployé au préalable
     *                       (address(0) = à configurer après via setInsectStorage)
     */
    constructor(address initialOwner, address _artist, address _insectStorage)
        ERC721("Adhesion Rescoe", "RESCOE")
    {
        if (initialOwner == address(0)) revert ZeroOwner();
        transferOwnership(initialOwner);
        artist = _artist;
        if (_insectStorage != address(0)) {
            insectStorage = _insectStorage;
            emit InsectStorageUpdated(address(0), _insectStorage);
        }
        // valeurs par défaut, à ajuster via setBaseEvolvePrices en prod
        baseEvolvePrice = [1000000000000000, 1500000000000000, 2000000000000000];
    }

    // ========== RESCOE MANAGER ==========

    function setRescoeManager(address _rescoeManager) external onlyOwner {
        if (_rescoeManager == address(0)) revert ZeroAddress();
        emit RescoeManagerUpdated(rescoeManager, _rescoeManager);
        rescoeManager = _rescoeManager;
    }

    function mettreAJourPoints(address user, uint256 points) external override {
        if (msg.sender != rescoeManager) revert OnlyManager();
        if (points == 0) revert ZeroPoints();
        rewardPoints[user] += points;
        emit RewardsAdded(user, points);
    }

    function spendPoints(uint256 points) external {
        if (rewardPoints[msg.sender] < points) revert NotEnoughPoints();
        rewardPoints[msg.sender] -= points;
        emit RewardsDeducted(msg.sender, points);
    }

    // ========== ADMIN SETTERS ==========

    function setArtist(address _artist) external onlyOwner {
        if (_artist == address(0)) revert ZeroAddress();
        address oldArtist = artist;
        artist = _artist;
        emit ArtistUpdated(oldArtist, _artist);
    }

    function setRelayer(address _relayer) external onlyOwner {
        if (_relayer == address(0)) revert ZeroAddress();
        relayer = _relayer;
    }

    function setMintPrice(uint256 newPrice) public onlyOwner {
        require(newPrice >= trialPrice && newPrice <= autoPrice);
        mintPrice = newPrice;
        emit MintPriceChanged(newPrice);
    }

    function setAnnualDuration(uint256 _duration) external onlyOwner {
        annualDuration = _duration;
    }

    function setLockPriceFactor(uint256 num, uint256 den) external onlyOwner {
        if (den == 0) revert DenominatorZero();
        lockPriceFactorNum = num;
        lockPriceFactorDen = den;
    }

    function setBaseEvolvePrices(uint256[] memory prices) external onlyOwner {
        if (prices.length != 3) revert ExpectThreePrices();
        if (prices[0] >= prices[1] || prices[1] >= prices[2]) revert NonIncreasingPrices();
        baseEvolvePrice = prices;
    }

    function setMaxMintsPerYear(uint8 newMax) external onlyOwner {
        if (newMax == 0 || newMax > 10) revert MaxMintsConfig();
        maxMintsPerYear = newMax;
        emit MaxMintsPerYearChanged(newMax);
    }

    function setLevelDurations(uint256[4] memory durations) external onlyOwner {
        levelDurations = durations;
    }

    // ========== ON-CHAIN IMAGE STORAGE REFERENCE ==========

    /**
     * @notice Définit l'adresse du contrat InsectImageStorage.
     *         À appeler une fois après déploiement.
     */
    function setInsectStorage(address _storage) external onlyOwner {
        if (_storage == address(0)) revert ZeroAddress();
        emit InsectStorageUpdated(insectStorage, _storage);
        insectStorage = _storage;
    }

    /**
     * @notice Ajuste la répartition des frais en basis points.
     * @dev La somme relayer + artist + assoc DOIT être exactement égale à FEE_DENOMINATOR (100 000).
     *      Typiquement : augmenter relayerBP si le relayer se vide,
     *                    ajuster artistBP selon les accords avec l'artiste.
     * @param _relayerBP  Part du relayer (ex: 5882 = 5.882%)
     * @param _artistBP   Part de l'artiste (ex: 1990 = 1.990%)
     * @param _assocBP    Part de l'association (ex: 92128 = 92.128%)
     */
    function setFeeBasisPoints(
        uint256 _relayerBP,
        uint256 _artistBP,
        uint256 _assocBP
    ) external onlyOwner {
        if (_relayerBP + _artistBP + _assocBP != FEE_DENOMINATOR) revert DenominatorZero();
        relayerBP = _relayerBP;
        artistBP  = _artistBP;
        assocBP   = _assocBP;
        emit FeeBasisPointsUpdated(_relayerBP, _artistBP, _assocBP);
    }

// ========== TOKEN URI (OVERRIDE ON-CHAIN) ==========

    /**
     * @notice Retourne le tokenURI.
     *
     * - Nouveaux tokens (carte d'adhésion + œufs) : délègue à InsectImageStorage.generateTokenURI()
     *   qui génère le JSON 100% on-chain avec l'image GIF stockée.
     */
    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721)
        returns (string memory)
    {
        if (_tokenInsectKey[tokenId] != bytes32(0)) {
            address tokenOwner = _ownerOf(tokenId);
            if (tokenOwner == address(0)) revert InvalidTokenId();
            if (insectStorage == address(0)) revert InsectStorageNotSet();
            MembershipInfo memory info = membershipInfo[tokenId];
            return IInsectImageStorage(insectStorage).generateTokenURI(
                _tokenInsectKey[tokenId],
                _tokenFamily[tokenId],
                _names[tokenOwner],
                _biographies[tokenOwner],
                _tokenLore[tokenId],
                _tokenRoles[tokenId],
                info.isAnnual,
                info.autoEvolve,
                info.level
            );
        }
        revert InvalidTokenId();
    }

    // ========== VIEWS ==========

    /**
     * @notice Retourne tous les tokenIds détenus par ownerAddr.
     *         O(1) — index maintenu dans _afterTokenTransfer.
     */
    function getTokensByOwner(address ownerAddr) public view returns (uint256[] memory) {
        return _ownedTokens[ownerAddr];
    }

    function getUserInfo(address user) public view returns (
        bool membershipValid,
        string memory name,
        string memory bio
    ) {
        if (!members[user].exists) revert UserNotMember();

        uint256[] memory tokens = getTokensByOwner(user);
        membershipValid = false;

        for (uint256 i = 0; i < tokens.length; i++) {
            if (getRemainingMembershipTime(tokens[i]) > 0) {
                membershipValid = true;
                break;
            }
        }

        name = _names[user];
        bio  = _biographies[user];
        return (membershipValid, name, bio);
    }

    function getRemainingMembershipTime(uint256 tokenId) public view returns (uint256) {
        if (_ownerOf(tokenId) == address(0)) return 0;
        MembershipInfo memory info = membershipInfo[tokenId];
        if (info.isEgg) return 0;
        uint256 exp = info.expirationTimestamp;
        return block.timestamp >= exp ? 0 : exp - block.timestamp;
    }

    // canEvolve() supprimée (EIP-170) : calculer off-chain via membershipInfo + levelDurations.

    function getTokenDetails(uint256 tokenId) public view returns (
        address ownerAddr,
        uint8 role,
        uint256 mintTimestamp,
        uint256 price,
        string memory name,
        string memory bio,
        uint256 remainingTime,
        bool forSale,
        uint8 level,
        bool autoEvolve,
        uint256 expTimestamp
    ) {
        if (_ownerOf(tokenId) == address(0)) revert TokenNotExist();
        ownerAddr     = _ownerOf(tokenId);
        role          = _tokenRoles[tokenId];
        mintTimestamp = _mintTimestamps[tokenId];
        price         = _tokenPrices[tokenId];
        name          = _names[ownerAddr];
        bio           = _biographies[ownerAddr];
        remainingTime = getRemainingMembershipTime(tokenId);
        forSale       = _tokenForSale[tokenId];

        MembershipInfo memory info = membershipInfo[tokenId];
        level       = info.level;
        autoEvolve  = info.autoEvolve;
        expTimestamp = info.expirationTimestamp;
    }

    /**
     * @notice Retourne les adresses enregistrées pour un rôle.
     *         Peut contenir des entrées stales (membres burnés) — filtrer off-chain
     *         via `members[addr].exists && members[addr].role == role`.
     */
    function getMembersByRole(uint256 role) external view returns (address[] memory) {
        return membersByRole[role];
    }

    // ========== MINTING ==========

    /**
     * @notice Mint une carte d'adhésion.
     *
     * @param insectKey       Clé unique de l'insecte (ex: "KorvuBeta")
     * @param displayName     Nom d'affichage de l'insecte (ex: "Korvu Beta")
     * @param insectFamily    Famille de l'insecte (ex: "Korvus")
     * @param role            0=Membre 1=Artiste 2=Poete 3=Photographe
     * @param name            Nom de l'adhérent
     * @param bio             Biographie de l'adhérent
     * @param isAnnual        true = adhésion annuelle, false = essai
     * @param autoEvolveChoice true = évolution automatique
     *
     * Gas : ~300K (vs ~50M avec tokenUri en paramètre).
     */
    function safeMint(
        string memory insectKey,
        string memory displayName,
        string memory insectFamily,
        uint256 role,
        string memory name,
        string memory bio,
        bool isAnnual,
        bool autoEvolveChoice
    ) external payable nonReentrant {
        if (role > 3) revert InvalidRole();

        // Essai ne peut pas être auto
        if (!isAnnual && autoEvolveChoice) revert TrialCannotBeAuto();

        require(IInsectImageStorage(insectStorage).isInsectRegistered(insectKey));
        uint256 requiredPrice = isAnnual ? (autoEvolveChoice ? autoPrice : mintPrice) : trialPrice;

        if (msg.value < requiredPrice) revert InsufficientFunds();

        uint256 currentYear = block.timestamp / 365 days;
        if (mintsPerYear[msg.sender][currentYear] >= maxMintsPerYear) revert MaxMintsReached();
        mintsPerYear[msg.sender][currentYear]++;

        // Graine déterministe stockée via nonce — front lit mintNonce[user] AVANT le mint.
        mintNonce[msg.sender]++;

        uint256 tokenId = _tokenIdCounter.current();
        _tokenIdCounter.increment();

        _safeMint(msg.sender, tokenId);

        // Stockage léger : clé + nom + famille (pas de tokenURI)
        bytes32 keyHash = keccak256(bytes(insectKey));
        _tokenInsectKey[tokenId]   = keyHash;
        _tokenDisplayName[tokenId] = displayName;
        _tokenFamily[tokenId]      = insectFamily;

        _initToken(tokenId, msg.sender, role, name, bio, isAnnual, autoEvolveChoice);
        _distributePaymentBP(msg.value, requiredPrice);
        paid[tokenId] = true;

        emit NFTMinted(msg.sender, tokenId);
    }

    // ========== MARCHÉ ==========

    function listTokenForSale(uint256 tokenId, uint256 price) external {
        if (_ownerOf(tokenId) != msg.sender) revert Unauthorized();
        if (price == 0) revert InvalidPrice();
        if (getRemainingMembershipTime(tokenId) > 0) revert MembershipActive();
        // Œufs : prix minimum = mintPrice pour que 50 % revienne à l'asso
        if (membershipInfo[tokenId].isEgg && price < mintPrice) revert InvalidPrice();

        _tokenPrices[tokenId]  = price;
        _tokenForSale[tokenId] = true;
        emit NFTListedForSale(tokenId, price);
    }

    function buyNFT(uint256 tokenId) external payable nonReentrant {
        if (!_tokenForSale[tokenId]) revert NotForSale();
        uint256 price = _tokenPrices[tokenId];
        if (msg.value < price) revert InsufficientFunds();

        address seller = _ownerOf(tokenId);
        bool isEgg     = membershipInfo[tokenId].isEgg;

        // CEI : effets avant interactions
        delete _tokenPrices[tokenId];
        delete _tokenForSale[tokenId];
        members[msg.sender].exists = true;
        members[msg.sender].role   = members[seller].role;
        rewardPoints[msg.sender]  += pointsToAdd;

        if (isEgg) {
            // Œuf : 50 % vendeur, 50 % asso — transfert forcé via contrat uniquement
            _eggSaleActive = true;
            _transfer(seller, msg.sender, tokenId);
            _eggSaleActive = false;
            uint256 half = price / 2;
            _safeTransferETH(seller, half);
            _safeTransferETH(owner(), price - half);
        } else {
            uint256 sellerShare  = (price * 90) / 100;
            uint256 royaltyPool  = price - sellerShare;
            uint256 assoc        = (royaltyPool * assocBP)   / FEE_DENOMINATOR;
            uint256 artistShare  = (royaltyPool * artistBP)  / FEE_DENOMINATOR;
            uint256 relayerShare = (royaltyPool * relayerBP) / FEE_DENOMINATOR;
            if (assoc + artistShare + relayerShare < royaltyPool) {
                assoc += royaltyPool - (assoc + artistShare + relayerShare);
            }
            _transfer(seller, msg.sender, tokenId);
            _safeTransferETH(seller, sellerShare);
            _safeTransferETH(owner(), assoc);
            if (artistShare > 0)  _safeTransferETH(artist,  artistShare);
            if (relayerShare > 0) _safeTransferETH(relayer, relayerShare);
        }

        uint256 excess = msg.value - price;
        if (excess > 0) _safeTransferETH(msg.sender, excess);

        emit NFTSold(tokenId, msg.sender, price);
    }

    function _safeTransferETH(address to, uint256 value) internal {
        (bool success, ) = payable(to).call{value: value}("");
        if (!success) revert TransferFailed();
    }

    /**
     * @dev Bloque les transferts secondaires (OpenSea, Blur…) :
     *      - Adhésions actives  → MembershipActive
     *      - Œufs               → EggNotTransferable (sauf via buyNFT → _eggSaleActive=true)
     *      Mint (from=0) et Burn (to=0) toujours autorisés.
     */
    function _beforeTokenTransfer(address from, address to, uint256 tokenId, uint256 batchSize)
        internal
        override(ERC721)
    {
        super._beforeTokenTransfer(from, to, tokenId, batchSize);
        if (from == address(0) || to == address(0) || batchSize != 1) return;
        MembershipInfo storage info = membershipInfo[tokenId];
        delete _tokenForSale[tokenId];
        if (info.isEgg) {
            if (!_eggSaleActive) revert EggNotTransferable();
        } else if (getRemainingMembershipTime(tokenId) > 0) {
            revert MembershipActive();
        }
        // A new holder must pay before publishing.
        delete paid[tokenId];
    }

    /**
     * @dev Maintient l'index O(1) owner→tokens après chaque mint/transfer/burn.
     *      Les lectures via getTokensByOwner() ne font plus de boucle.
     */
    function _afterTokenTransfer(address from, address to, uint256 tokenId, uint256 batchSize)
        internal
        override(ERC721)
    {
        super._afterTokenTransfer(from, to, tokenId, batchSize);
        if (batchSize != 1) return;
        if (from != address(0)) _removeFromOwnerList(from, tokenId);
        if (to   != address(0)) {
            _tokenOwnerIndex[tokenId] = _ownedTokens[to].length;
            _ownedTokens[to].push(tokenId);
        }
    }

    /// @dev Retire tokenId de la liste de `from` en swap-and-pop O(1).
    function _removeFromOwnerList(address from, uint256 tokenId) private {
        uint256 idx  = _tokenOwnerIndex[tokenId];
        uint256 last = _ownedTokens[from].length - 1;
        if (idx != last) {
            uint256 lastId = _ownedTokens[from][last];
            _ownedTokens[from][idx] = lastId;
            _tokenOwnerIndex[lastId] = idx;
        }
        _ownedTokens[from].pop();
        delete _tokenOwnerIndex[tokenId];
    }

    // ========== RELAYER MINT ==========

    address public mintRelayer;

    /**
     * @notice Mint gratuit via relayer (expo IRL, paiement Stripe…).
     *
     * @param insectKey    Clé unique de l'insecte
     * @param displayName  Nom d'affichage de l'insecte
     * @param insectFamily Famille de l'insecte
     */
    function relayerMint(
        address recipient,
        string memory insectKey,
        string memory displayName,
        string memory insectFamily,
        uint256 role,
        string memory name,
        string memory bio,
        bool isAnnual,
        bool autoEvolveChoice
    ) external {
        if (msg.sender != mintRelayer) revert OnlyRelayer();
        if (recipient == address(0)) revert InvalidRecipient();

        uint256 tokenId = _tokenIdCounter.current();
        _tokenIdCounter.increment();

        _safeMint(recipient, tokenId);

        bytes32 keyHash = keccak256(bytes(insectKey));
        _tokenInsectKey[tokenId]   = keyHash;
        _tokenDisplayName[tokenId] = displayName;
        _tokenFamily[tokenId]      = insectFamily;

        _initToken(tokenId, recipient, role, name, bio, isAnnual, autoEvolveChoice);

        emit NFTMinted(recipient, tokenId);
    }

    function setMintRelayer(address _mintRelayer) external onlyOwner {
        if (_mintRelayer == address(0)) revert ZeroAddress();
        address oldRelayer = mintRelayer;
        mintRelayer = _mintRelayer;
        emit MintRelayerUpdated(oldRelayer, _mintRelayer);
    }



    /**
     * @notice Mint en lot (admin seulement).
     *
     * @param insectKeys    Clés des insectes (1 par destinataire)
     * @param displayNames  Noms d'affichage (1 par destinataire)
     * @param insectFamilies Familles (1 par destinataire)
     */
    function mintMultiple(
        address[] memory recipients,
        string[] memory insectKeys,
        string[] memory displayNames,
        string[] memory insectFamilies,
        uint256[] memory roles,
        string[] memory names,
        string[] memory bios
    ) external onlyOwner nonReentrant {
        uint256 length = recipients.length;

        if (length > 100) revert MaxBatch();
        if (
            length != insectKeys.length    ||
            length != displayNames.length  ||
            length != insectFamilies.length ||
            length != roles.length         ||
            length != names.length         ||
            length != bios.length
        ) revert ArraysMismatch();

        uint256[] memory tokenIds = new uint256[](length);

        for (uint256 i = 0; i < length; i++) {
            if (roles[i] > 3) revert InvalidRole();
            if (recipients[i] == address(0)) revert ZeroAddress();

            uint256 tokenId = _tokenIdCounter.current();
            _tokenIdCounter.increment();
            tokenIds[i] = tokenId;

            _safeMint(recipients[i], tokenId);

            bytes32 keyHash = keccak256(bytes(insectKeys[i]));
            _tokenInsectKey[tokenId]   = keyHash;
            _tokenDisplayName[tokenId] = displayNames[i];
            _tokenFamily[tokenId]      = insectFamilies[i];

            _initToken(
                tokenId,
                recipients[i],
                roles[i],
                names[i],
                bios[i],
                true,  // isAnnual
                true   // autoEvolve (forcé en batch)
            );

            emit NFTMinted(recipients[i], tokenId);
        }

        emit MultipleNFTsMinted(recipients, tokenIds);
    }

    function _initToken(
        uint256 tokenId,
        address ownerAddr,
        uint256 role,
        string memory name,
        string memory bio,
        bool isAnnual,
        bool autoEvolveChoice
    ) internal {
        _names[ownerAddr]       = name;
        _biographies[ownerAddr] = bio;

        if (!members[ownerAddr].exists) {
            members[ownerAddr] = Member({
                role: role,
                exists: true,
                mintTimestamp: block.timestamp,
                isForSale: false
            });
            membersByRole[role].push(ownerAddr);
        }

        membershipInfo[tokenId] = MembershipInfo({
            level: 0,
            autoEvolve: autoEvolveChoice,
            startTimestamp: block.timestamp,
            expirationTimestamp: block.timestamp + (isAnnual ? annualDuration : levelDurations[0]),
            totalYears: isAnnual ? 1 : 0,
            locked: false,
            isEgg: false,
            isAnnual: isAnnual
        });

        _tokenRoles[tokenId]      = uint8(role);
        _mintTimestamps[tokenId]  = block.timestamp;

        rewardPoints[ownerAddr] += pointsToAdd;
        emit RewardsAdded(ownerAddr, pointsToAdd);
    }

    // ========== EVOLUTION ==========

    /**
     * @notice Évolue un token vers le niveau suivant.
     *
     * Mise à jour in-place : le tokenId reste identique, les données insecte
     * sont remplacées par celles de la nouvelle forme, et l'état précédent est
     * archivé dans evolutionHistory[tokenId].
     * Aucun burn ni nouveau mint — les GIFs restent dans InsectImageStorage.
     *
     * Le relayer doit avoir uploadé le GIF du nouvel insecte dans InsectImageStorage
     * AVANT d'appeler evolve() (même flow que lors d'une adhésion).
     *
     * @param newInsectKey    Clé de l'insecte évolué (ex: "KorvuAlpha")
     * @param newDisplayName  Nom d'affichage de la nouvelle forme
     * @param newInsectFamily Famille (inchangée en général)
     */
    function evolve(
        uint256 tokenId,
        string memory newInsectKey,
        string memory newDisplayName,
        string memory newInsectFamily
    ) public payable nonReentrant {
        if (_ownerOf(tokenId) == address(0)) revert TokenNotExist();
        if (bytes(newInsectKey).length == 0) revert EmptyInsectKey();
        address ownerAddr = _ownerOf(tokenId);

        MembershipInfo storage info = membershipInfo[tokenId]; // storage pour mise à jour directe

        if (msg.sender != ownerAddr && msg.sender != relayer) revert Unauthorized();
        if (info.locked) revert LockedInsect();
        if (msg.sender == relayer && !info.autoEvolve) revert AutoEvolveDisabled();
        if (info.level >= MAX_LEVEL) revert MaxLevelReached();
        require(!info.isEgg && IInsectImageStorage(insectStorage).isInsectRegistered(newInsectKey));
        if (block.timestamp < info.startTimestamp + levelDurations[info.level]) revert NotReady();

        bool isAutoCall  = (msg.sender == relayer && info.autoEvolve);
        uint256 reqPrice = _computeEvolvePrice(info.level, info.autoEvolve, info.totalYears, isAutoCall);

        if (isAutoCall) {
            if (msg.value != 0) revert RelayerShouldNotPay();
        } else {
            if (msg.value < reqPrice) revert InsufficientFunds();
        }

        // 📚 Archive l'état AVANT évolution
        evolutionHistory[tokenId].push(EvolutionSnapshot({
            insectKeyHash: _tokenInsectKey[tokenId],
            timestamp: uint64(block.timestamp),
            fromLevel: info.level
        }));

        // 🔄 Mise à jour in-place (même tokenId, pas de burn)
        _tokenInsectKey[tokenId]   = keccak256(bytes(newInsectKey));
        _tokenDisplayName[tokenId] = newDisplayName;
        _tokenFamily[tokenId]      = newInsectFamily;

        uint8 newLevel = info.level + 1;
        if (info.level == MAX_LEVEL - 1) info.totalYears++;
        info.level          = newLevel;
        info.startTimestamp = block.timestamp;
        if (!info.isAnnual) {
            info.expirationTimestamp = block.timestamp + levelDurations[newLevel];
        }

        if (!isAutoCall && reqPrice > 0) {
            rewardPoints[ownerAddr] += BURN_POINTS_REWARD;
        }

        _distributePaymentBP(msg.value, reqPrice);
        emit LevelEvolved(tokenId, newLevel);
    }

    function _computeEvolvePrice(
        uint8 level,
        bool autoEvolveFlag,
        uint256 totalYears,
        bool isAutoCall
    ) internal view returns (uint256) {
        if (isAutoCall && autoEvolveFlag && totalYears >= 1) {
            return 0;
        }

        if (baseEvolvePrice.length != 3) revert EvolvePricesNotSet();
        uint256 price = baseEvolvePrice[level];

        if (!autoEvolveFlag && totalYears >= 1) {
            price = price / 10;
        }

        return price;
    }

    function _distributePaymentBP(uint256 sentValue, uint256 amountToDistribute) internal {
        uint256 assocAmt   = (amountToDistribute * assocBP)   / FEE_DENOMINATOR;
        uint256 artistAmt  = (amountToDistribute * artistBP)  / FEE_DENOMINATOR;
        uint256 relayerAmt = (amountToDistribute * relayerBP) / FEE_DENOMINATOR;
        uint256 sum        = assocAmt + artistAmt + relayerAmt;

        if (sum < amountToDistribute) {
            assocAmt += amountToDistribute - sum;
        }

        // ✅ Si artist ou relayer non configurés → leur part revient à l'asso
        if (artist  == address(0)) { assocAmt += artistAmt;  artistAmt  = 0; }
        if (relayer == address(0)) { assocAmt += relayerAmt; relayerAmt = 0; }

        if (assocAmt > 0)   _safeTransferETH(owner(), assocAmt);
        if (artistAmt  > 0) _safeTransferETH(artist,  artistAmt);
        if (relayerAmt > 0) _safeTransferETH(relayer, relayerAmt);

        if (sentValue > amountToDistribute) {
            _safeTransferETH(msg.sender, sentValue - amountToDistribute);
        }
    }

    // ========== LOCK & ONE YEAR ==========

    function lockAndExtendOneYear(uint256 tokenId) external payable nonReentrant {
        if (_ownerOf(tokenId) != msg.sender) revert Unauthorized();
        MembershipInfo storage info = membershipInfo[tokenId];
        if (info.locked) revert AlreadyLocked();
        require(!info.isEgg);

        uint256 lockPrice = (mintPrice * lockPriceFactorNum) / lockPriceFactorDen;
        if (msg.value < lockPrice) revert InsufficientFunds();

        info.level       = MAX_LEVEL;
        info.autoEvolve  = false;
        info.locked      = true;

        info.startTimestamp      = block.timestamp;
        info.expirationTimestamp = block.timestamp + annualDuration;
        info.totalYears          += 1;

        _distributePaymentBP(msg.value, lockPrice);
    }

    // ========== RENEWAL ==========

    function renewMembership(uint256 tokenId) external payable nonReentrant {
        require(!membershipInfo[tokenId].isEgg);
        if (_ownerOf(tokenId) != msg.sender) revert Unauthorized();
        if (msg.value < mintPrice) revert InsufficientFunds(); // [L2 fix] était != (strict)

        MembershipInfo storage info = membershipInfo[tokenId];

        uint256 nowTs = block.timestamp;
        uint256 base  = info.expirationTimestamp > nowTs
            ? info.expirationTimestamp
            : nowTs;

        uint256 maxYear   = base + annualDuration;
        uint256 extend    = info.isAnnual ? annualDuration : levelDurations[info.level];
        uint256 newExpiry = base + extend;

        info.expirationTimestamp = newExpiry > maxYear ? maxYear : newExpiry;

        if (base == nowTs) {
            info.startTimestamp = nowTs;
        }

        _distributePaymentBP(msg.value, mintPrice);
        paid[tokenId] = true;
        rewardPoints[msg.sender] += pointsToAdd;

        emit MembershipRenewed(tokenId, msg.sender, base != info.expirationTimestamp);
    }

    // ========== REPRODUCTION (ŒUFS — 100% on-chain) ==========================

    /**
     * @notice Crée un œuf via reproduction de deux tokens lvl MAX.
     *         100% on-chain : image depuis InsectImageStorage (clé "OeufRescoe"),
     *         lore per-token avec les noms des parents géniteurs.
     */
    function reproduce(
        uint256 parentA,
        uint256 parentB,
        uint8 eggIndex
    ) external payable nonReentrant {
        if (parentA == parentB) revert DifferentParents();
        if (_ownerOf(parentA) != msg.sender || _ownerOf(parentB) != msg.sender) revert Unauthorized();

        uint256 currentYear = block.timestamp / 365 days;
        if (mintsPerYear[msg.sender][currentYear] >= maxMintsPerYear) revert TooManyPerYear();

        MembershipInfo memory infoA = membershipInfo[parentA];
        MembershipInfo memory infoB = membershipInfo[parentB];
        if (infoA.level != MAX_LEVEL || infoB.level != MAX_LEVEL) revert NeedMaxLevel();
        if (infoA.totalYears < 1 || infoB.totalYears < 1) revert NeedOneYear();
        if (rewardPoints[msg.sender] < REPRODUCE_POINTS_COST) revert NotEnoughPoints();
        if (msg.value < mintPrice / 2) revert InsufficientFunds();         // [C1] fix
        if (eggIndex < 1 || eggIndex > 9) revert InvalidRole();            // [C2] fix — InvalidRole réutilisé (même sémantique: paramètre invalide)

        rewardPoints[msg.sender] -= REPRODUCE_POINTS_COST;

        uint256 eggId = _tokenIdCounter.current();
        _tokenIdCounter.increment();
        _safeMint(msg.sender, eggId);

        // On-chain egg identity — clé sélectionnée par le frontend (OEUF1..OEUF9)
        bytes memory eggKeyBytes = abi.encodePacked("OEUF", bytes1(uint8(48) + eggIndex));
        _tokenInsectKey[eggId]   = keccak256(eggKeyBytes);
        _tokenDisplayName[eggId] = string(abi.encodePacked("Oeuf ", bytes1(uint8(48) + eggIndex)));
        _tokenFamily[eggId]      = "Oeuf";

        // Lore per-token : retrace la filiation de l'oeuf
        _tokenLore[eggId] = string(abi.encodePacked(
            "Oeuf issu de ",
            _tokenDisplayName[parentA],
            " x ",
            _tokenDisplayName[parentB],
            "."
        ));

        membershipInfo[eggId] = MembershipInfo({
            level: 0,
            autoEvolve: true,
            startTimestamp: block.timestamp, // [L3 fix] était 0 → EggNotReady était dead code
            expirationTimestamp: 0,
            totalYears: 0,
            locked: false,
            isEgg: true,
            isAnnual: false
        });

        _tokenRoles[eggId]      = _tokenRoles[parentA];
        _mintTimestamps[eggId]  = block.timestamp;

        // Génétique de l'œuf — les deux parents géniteurs, lisibles pour toujours.
        reproductionParents[eggId] = [parentA, parentB];

        _distributePaymentBP(msg.value, mintPrice / 2);
        mintsPerYear[msg.sender][currentYear]++;

        emit NFTMinted(msg.sender, eggId);
        emit RewardsDeducted(msg.sender, REPRODUCE_POINTS_COST);
    }

    /**
     * @notice Fait éclore un œuf → nouveau token insecte (level 0, adhésion annuelle).
     *
     * L'œuf reste dans le wallet comme artefact historique (non brûlé).
     * Le GIF du nouvel insecte doit être uploadé dans InsectImageStorage AVANT
     * l'appel (même flow que lors d'une adhésion standard).
     *
     * @param newInsectKey    Clé de l'insecte éclos (ex: "KorvuBeta")
     * @param newDisplayName  Nom d'affichage
     * @param newInsectFamily Famille de l'insecte
     */
    function hatchEgg(
        uint256 eggId,
        string memory newInsectKey,
        string memory newDisplayName,
        string memory newInsectFamily
    ) external nonReentrant {
        if (_ownerOf(eggId) != msg.sender) revert Unauthorized();
        if (bytes(newInsectKey).length == 0) revert EmptyInsectKey();
        require(IInsectImageStorage(insectStorage).isInsectRegistered(newInsectKey));
        if (_eggHatched[eggId]) revert EggAlreadyHatched();

        MembershipInfo memory eggInfo = membershipInfo[eggId];
        if (!eggInfo.isEgg) revert NotAnEgg();
        if (block.timestamp < eggInfo.startTimestamp + levelDurations[0]) revert EggNotReady();

        // Verrou : l'œuf reste mais ne peut éclore qu'une seule fois
        _eggHatched[eggId] = true;

        // Mint du nouvel insecte (comme une adhésion)
        uint256 newId = _tokenIdCounter.current();
        _tokenIdCounter.increment();
        _safeMint(msg.sender, newId);

        _tokenInsectKey[newId]   = keccak256(bytes(newInsectKey));
        _tokenDisplayName[newId] = newDisplayName;
        _tokenFamily[newId]      = newInsectFamily;

        // Généalogie : cet insecte est né de cet œuf
        hatchedFromEgg[newId] = eggId;

        // Adhésion annuelle qui démarre maintenant (level 0, comme un adhérent neuf)
        membershipInfo[newId] = MembershipInfo({
            level: 0,
            autoEvolve: true,
            startTimestamp: block.timestamp,
            expirationTimestamp: block.timestamp + annualDuration,
            totalYears: 1,
            locked: false,
            isEgg: false,
            isAnnual: true
        });

        _tokenRoles[newId]     = _tokenRoles[eggId];
        _mintTimestamps[newId] = block.timestamp;

        rewardPoints[msg.sender] += pointsToAdd;
        emit RewardsAdded(msg.sender, pointsToAdd);

        emit EggHatched(eggId, msg.sender);
        emit NFTMinted(msg.sender, newId);
    }

    // ========== UTILITAIRES ==========

    function burnNFT(uint256 tokenId) external {
        address ownerAddr = _ownerOf(tokenId);
        if (ownerAddr != msg.sender) revert Unauthorized();

        rewardPoints[msg.sender] += BURN_POINTS_REWARD;
        emit RewardsAdded(msg.sender, BURN_POINTS_REWARD);

        delete paid[tokenId];
        delete membershipInfo[tokenId];
        delete _tokenRoles[tokenId];
        delete _mintTimestamps[tokenId];
        delete _tokenPrices[tokenId];
        delete _tokenForSale[tokenId];
        // _tokenInsectKey[tokenId] et evolutionHistory[tokenId] sont conservés pour l'historique.
        delete _tokenDisplayName[tokenId];
        delete _tokenFamily[tokenId];
        delete _tokenLore[tokenId];

        emit TokenBurned(tokenId, ownerAddr);
        _burn(tokenId);

        if (balanceOf(msg.sender) == 0) {
            members[msg.sender].exists = false;
        }
    }

    function removeNFTFromSale(uint256 tokenId) public {
        if (_ownerOf(tokenId) != msg.sender) revert Unauthorized();
        _tokenForSale[tokenId] = false;
    }

    function getTotalMinted() public view returns (uint256) {
        return _tokenIdCounter.current();
    }

    function setNameAndBio(uint256 tokenId, string memory name, string memory bio) public {
        if (msg.sender != _ownerOf(tokenId)) revert OwnerUpdateOnly();
        _names[msg.sender]       = name;
        _biographies[msg.sender] = bio;
    }

    function withdraw() external onlyOwner nonReentrant {
        uint256 bal = address(this).balance;
        if (bal == 0) revert NoETH();
        (bool ok, ) = owner().call{value: bal}("");
        if (!ok) revert TransferFailed();
    }

    // =========================================================================
    // HISTORIQUE D'ÉVOLUTION — lecture on-chain complète
    // =========================================================================

    /**
     * NOTE : getMintSeed() retiré pour rester sous 24 KB (EIP-170).
     * Seed calculable off-chain (ethers.js v6) :
     *
     *   const nonce = await contract.mintNonce(user);
     *   const seed = ethers.solidityPackedKeccak256(['address','uint256'], [user, nonce]);
     *
     * NOTE : Lire l'historique complet d'un token (off-chain) :
     *
     *   // Formes précédentes (une entrée par évolution passée)
     *   const histLen = await contract.evolutionHistory(tokenId, 0); // revert si vide
     *   // → utiliser un try/catch ou itérer avec index jusqu'à revert
     *
     *   // Si né d'un œuf :
     *   const eggId = await contract.hatchedFromEgg(tokenId);
     *   if (eggId) {
     *     const [parentA, parentB] = await Promise.all([
     *       contract.reproductionParents(eggId, 0),
     *       contract.reproductionParents(eggId, 1)
     *     ]);
     *   }
     *
     *   // Nonce de mint (pour recalculer la graine de sélection d'insecte) :
     *   const nonce = await contract.mintNonce(user);
     *
     * Les mappings evolutionHistory, hatchedFromEgg, reproductionParents et
     * _tokenInsectKey sont public → getters auto-générés par Solidity.
     */
}
