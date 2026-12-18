// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "@openzeppelin/contracts/utils/Base64.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/**
 * ArtImageStorage
 *
 * On-chain storage for 1/1 JPEG artwork images.
 * Content-addressed by keccak256(image_base64_data_uri).
 *
 * Upload flow (artist pays gas directly via MetaMask):
 *   1. uploadChunks(imageHash, chunks[])  -- 4 chunks per tx max, ~52M gas on Base
 *   2. finalizeImage(imageHash, mediaType) -- lock the image
 *   3. ArtNFTV2.mint(imageHash, name, description, editions) -- link to NFT
 *
 * generateTokenURI() is called by ArtNFTV2.tokenURI() -- pure view, no gas.
 */
contract ArtImageStorage {
    using Strings for uint256;

    // -------------------------------------------------------------------------
    // State
    // -------------------------------------------------------------------------

    struct ImageData {
        string[] chunks;
        bool     finalized;
        string   mediaType; // "image/jpeg", "image/png"
    }

    mapping(bytes32 => address) private uploader;
    mapping(bytes32 => ImageData) private _images;
    mapping(address => mapping(bytes32 => string[])) private pending;

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event ImageFinalized(bytes32 indexed imageHash, uint256 chunkCount, string mediaType);

    // =========================================================================
    // UPLOAD  (artist pays directly -- no role restriction)
    // =========================================================================

    /**
     * Upload multiple chunks in a single transaction.
     * Max 4 chunks of 20KB each = ~52M gas (under Base 60M limit).
     * Called multiple times until all chunks are uploaded.
     */
    function uploadChunks(bytes32 imageHash, string[] calldata chunks) external {
        require(!_images[imageHash].finalized, "ArtImg: already finalized");
        require(chunks.length > 0 && chunks.length <= 10, "ArtImg: 1-10 chunks");
        for (uint256 i = 0; i < chunks.length; i++) {
            pending[msg.sender][imageHash].push(chunks[i]);
        }
    }

    /**
     * Finalize an image once all chunks are uploaded.
     * @param mediaType "image/jpeg" or "image/png"
     */
    function uploadSingle(string calldata data,string calldata mediaType) external {
        bytes32 imageHash = keccak256(bytes(data));
        require(!_images[imageHash].finalized);
        delete pending[msg.sender][imageHash];
        pending[msg.sender][imageHash].push(data);
        finalizeImage(imageHash, mediaType);
    }

    function finalizeImage(bytes32 imageHash, string calldata mediaType) public {
        string[] storage parts = pending[msg.sender][imageHash];
        require(parts.length > 0 && parts.length <= 64, "ArtImg: chunks");
        bytes memory raw;
        for(uint i; i < parts.length; ++i) raw = bytes.concat(raw, bytes(parts[i]));
        require(keccak256(raw) == imageHash, "Wrong image");
        bytes32 mime = keccak256(bytes(mediaType));
        require(mime == keccak256("image/png") || mime == keccak256("image/jpeg"));
        bytes memory prefix = abi.encodePacked("data:", mediaType, ";base64,");
        require(raw.length > prefix.length);
        for(uint i; i < prefix.length; ++i) require(raw[i] == prefix[i]);
        for(uint i=prefix.length; i<raw.length; ++i) {
            uint8 c = uint8(raw[i]);
            require((c>=65 && c<=90) || (c>=97 && c<=122) || (c>=48 && c<=57) || c==43 || c==47 || c==61);
        }
        // Keep the chunks in place, avoid paying SSTORE for every byte a second time.
        uploader[imageHash] = msg.sender;
        require(!_images[imageHash].finalized,         "ArtImg: already finalized");
        _images[imageHash].finalized  = true;
        _images[imageHash].mediaType  = mediaType;
        emit ImageFinalized(imageHash, pending[uploader[imageHash]][imageHash].length, mediaType);
    }

    // =========================================================================
    // VIEW
    // =========================================================================

    function hasImage(bytes32 imageHash) external view returns (bool) {
        return _images[imageHash].finalized;
    }

    function getChunkCount(bytes32 imageHash) external view returns (uint256) {
        return pending[uploader[imageHash]][imageHash].length;
    }

    function getMediaType(bytes32 imageHash) external view returns (string memory) {
        return _images[imageHash].mediaType;
    }

    /** Returns the full assembled image (data URI ready for tokenURI embedding). */
    function getImage(bytes32 imageHash) public view returns (string memory) {
        require(_images[imageHash].finalized, "ArtImg: not finalized");
        string[] storage chunks = pending[uploader[imageHash]][imageHash];
        if (chunks.length == 1) return chunks[0];
        bytes memory result;
        for (uint256 i = 0; i < chunks.length; i++) {
            result = abi.encodePacked(result, bytes(chunks[i]));
        }
        return string(result);
    }

    // =========================================================================
    // TOKEN URI GENERATION  (called by ArtNFTV2.tokenURI)
    // =========================================================================

    /**
     * Generates the full on-chain tokenURI JSON.
     *
     * @param imageHash      keccak256 of the image data URI
     * @param name           artwork title
     * @param description    artwork description
     * @param artist         artist wallet address
     * @param tokenId        token ID within the collection
     * @param edition        edition number (1-based)
     * @param maxEditions    total editions for this artwork
     */
    function generateTokenURI(
        bytes32 imageHash,
        string  calldata name,
        string  calldata description,
        address artist,
        uint256 tokenId,
        uint256 edition,
        uint256 maxEditions
    ) external view returns (string memory) {

        string memory image = "";
        if (_images[imageHash].finalized) {
            image = getImage(imageHash);
        }

        string memory editionLabel = maxEditions == 1
            ? "1/1"
            : string(abi.encodePacked(edition.toString(), "/", maxEditions.toString()));

        bytes memory attrs = abi.encodePacked(
            '{"trait_type":"Edition","value":"', editionLabel, '"},',
            '{"trait_type":"Editions max","value":', maxEditions.toString(), '},',
            '{"trait_type":"Rarete","value":"',     _rarityLabel(maxEditions), '"},',
            '{"trait_type":"Artiste","value":"',    Strings.toHexString(uint160(artist), 20), '"},',
            '{"trait_type":"TokenId","value":',      tokenId.toString(), '}'
        );

        bytes memory json = abi.encodePacked(
            '{"name":"',        _escape(name),        '",',
            '"description":"',  _escape(description), '",',
            '"image":"',        image,                '",',
            '"artist":"',       Strings.toHexString(uint160(artist), 20), '",',
            '"attributes":[',   attrs,                ']}'
        );

        return string(abi.encodePacked(
            "data:application/json;base64,",
            Base64.encode(json)
        ));
    }

    // -------------------------------------------------------------------------
    // Internal helpers
    // -------------------------------------------------------------------------

    function _rarityLabel(uint256 maxEditions) internal pure returns (string memory) {
        if (maxEditions == 1)  return "1/1 Unique";
        if (maxEditions <= 3)  return "Tres rare";
        if (maxEditions <= 10) return "Rare";
        if (maxEditions <= 50) return "Peu commun";
        return "Commun";
    }

    function _escape(string memory s) internal pure returns (string memory) {
        bytes memory b = bytes(s);
        bytes memory out;
        for (uint256 i = 0; i < b.length; i++) {
            if      (b[i] == '"')  out = abi.encodePacked(out, bytes('\\"'));
            else if (b[i] == '\\') out = abi.encodePacked(out, bytes('\\\\'));
            else if (b[i] == '\n') out = abi.encodePacked(out, bytes('\\n'));
            else if (b[i] == '\r') out = abi.encodePacked(out, bytes('\\r'));
            else                   out = abi.encodePacked(out, b[i]);
        }
        return string(out);
    }
}
