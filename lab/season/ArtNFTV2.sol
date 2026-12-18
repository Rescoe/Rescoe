// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

import "./ICollectionFactory.sol";

/**
 * IArtImageStorage -- minimal interface for ArtImageStorage
 */
interface FileReader { function exists(bytes32 id) external view returns(bool); }
interface IArtImageStorage {
    function hasImage(bytes32 imageHash) external view returns (bool);
    function generateTokenURI(
        bytes32 imageHash,
        string  calldata name,
        string  calldata description,
        address artist,
        uint256 tokenId,
        uint256 edition,
        uint256 maxEditions
    ) external view returns (string memory);
}

/**
 * ArtNFTV2
 *
 * On-chain version of ArtNFT. Instead of storing an IPFS URI,
 * images are stored in ArtImageStorage and tokenURI is generated on-chain.
 *
 * Key differences from ArtNFT:
 *   - mint(bytes32 imageHash, string name, string description, uint256 editions)
 *   - tokenURI() delegates to ArtImageStorage.generateTokenURI()
 *   - No ERC721URIStorage dependency
 *
 * Everything else (sale flow, revenue split, points, editions) is identical.
 *
 * Deployment: via ArtFactoryV2 (same constructor signature as ArtNFT).
 */
contract ArtNFTV2 is ERC721, Ownable, ReentrancyGuard {
    using Counters for Counters.Counter;

    // -------------------------------------------------------------------------
    // State (same as ArtNFT)
    // -------------------------------------------------------------------------

    Counters.Counter private _tokenIdCounter;
    uint256 private _nextTokenUnique;
    uint256 private _totalSupply;
    uint256 private _maxSupplyFallback;

    uint256 public collectionId;
    string  public collectionType;

    ICollectionFactory private RescollectionContract;
    address public associationAddress;
    uint8   public associationFeeSharePercent;

    address[] public extraRecipients;
    uint256[] public extraPercents;

    mapping(uint256 => uint256) public _tokenCollections;
    mapping(uint256 => uint256[]) public _tokensByCollection;
    mapping(uint256 => uint256) public _mintDates;
    mapping(uint256 => address) public tokenCreator;
    mapping(uint256 => uint256) public _editionGroup;
    mapping(uint256 => uint256[]) public _editionGroupMembers;

    // Resale / listing
    mapping(uint256 => uint256)  public _tokenPrices;
    mapping(uint256 => bool)     public _tokenForSale;
    mapping(uint256 => uint256)  public _saleDates;
    mapping(uint256 => uint256)  public _transactionCounts;
    mapping(uint256 => uint256)  public _lastSalePrice;

    uint256 public lastMintedTokenId;

    // ── On-chain image storage ────────────────────────────────────────────────

    IArtImageStorage public artImageStorage;

    // Per artwork: imageHash, name, description, editions count
    struct ArtworkInfo {
        bytes32 imageHash;
        string  name;
        string  description;
        uint256 maxEditions;
        uint256 editionGroupId;
    }

    // tokenId -> artwork info
    mapping(uint256 => ArtworkInfo) private _artworks;

    // -------------------------------------------------------------------------
    // Events (same as ArtNFT)
    // -------------------------------------------------------------------------

    event NFTMinted(uint256 indexed tokenId, address indexed owner, bytes32 imageHash, uint256 editions);
    event NFTListedForSale(uint256 indexed tokenId, uint256 price);
    event NFTSold(uint256 indexed tokenId, address buyer, uint256 price);
    event NFTRemovedFromSale(uint256 indexed tokenId);
    event ArtImageStorageSet(address indexed storageAddr);

    // -------------------------------------------------------------------------
    // Constructor  (same signature as ArtNFT for factory compatibility)
    // -------------------------------------------------------------------------

    constructor(
        address initialOwner,
        string memory name_,
        string memory symbol_,
        uint256 _collectionId,
        string memory _collectionType,
        address _rescollection,
        address _association,
        uint8   _associationShare,
        uint256 _maxSupply,
        address[] memory _extraRecipients,
        uint256[] memory _extraPercents, address _files, address _images
    ) ERC721(name_, symbol_) {
        transferOwnership(initialOwner);
        files = FileReader(_files);
        artImageStorage = IArtImageStorage(_images);

        collectionId   = _collectionId;
        collectionType = _collectionType;

        RescollectionContract   = ICollectionFactory(_rescollection);
        associationAddress      = _association;
        associationFeeSharePercent = _associationShare;

        require(_associationShare <= 100, "Bad association share");
        require(_extraRecipients.length == _extraPercents.length, "Extras mismatch");

        uint256 totalExtra;
        for (uint256 i = 0; i < _extraPercents.length; i++) {
            totalExtra += _extraPercents[i];
        }
        require(totalExtra <= 100, "Extras too high");

        extraRecipients    = _extraRecipients;
        extraPercents      = _extraPercents;
        _maxSupplyFallback = _maxSupply;
    }

    // -------------------------------------------------------------------------
    // Admin
    // -------------------------------------------------------------------------

    function setArtImageStorage(address storageAddr) external onlyOwner {
        require(_totalSupply == 0 && address(artImageStorage) == address(0));
        artImageStorage = IArtImageStorage(storageAddr);
        emit ArtImageStorageSet(storageAddr);
    }

    // =========================================================================
    // MINT  (on-chain version)
    // =========================================================================

    /*
     * @param imageHash   keccak256 of the JPEG data URI -- must be finalized in ArtImageStorage
     * @param artName     artwork title (stored on-chain)
     * @param artDesc     artwork description (stored on-chain)
     * @param editions    number of editions to mint (1 for a true 1/1)
     */
    FileReader public immutable files;
    mapping(uint256 => bytes32) public content;
    mapping(bytes32 => uint256) public edition;
    event Published(uint256 indexed token, address indexed creator, bytes32 indexed file);

    function publish(bytes32 file) external onlyOwner nonReentrant returns(uint id) {
        require(address(files) != address(0) && files.exists(file) && edition[file] == 0);
        require(IPublicationGate(address(RescollectionContract)).canPublish(msg.sender,collectionId));
        require(_totalSupply < _maxSupplyFallback);
        _tokenIdCounter.increment();
        id = _tokenIdCounter.current();
        edition[file] = id;
        content[id] = file;
        _totalSupply++;
        lastMintedTokenId = id;
        _tokenCollections[id] = collectionId;
        _tokensByCollection[collectionId].push(id);
        tokenCreator[id] = msg.sender;
        _mintDates[id] = block.timestamp;
        _safeMint(msg.sender,id);
        emit Published(id,msg.sender,file);
    }

    function mint(
        bytes32 imageHash,
        string calldata artName,
        string calldata artDesc,
        uint256 editions
    ) external onlyOwner {
        require(address(artImageStorage) != address(0), "ArtImageStorage not set");
        require(address(files) == address(0) && IPublicationGate(address(RescollectionContract)).canPublish(msg.sender,collectionId));
        require(artImageStorage.hasImage(imageHash), "Image not finalized");
        require(editions > 0, "Editions must be > 0");
        require(_totalSupply + editions <= _maxSupplyFallback, "Max supply reached");

        uint256 tokenUnique = _nextTokenUnique++;
        uint256[] memory mintedIds = new uint256[](editions);

        for (uint256 i = 0; i < editions; i++) {
            _tokenIdCounter.increment();
            uint256 tokenId = _tokenIdCounter.current();

            _mint(msg.sender, tokenId);

            _artworks[tokenId] = ArtworkInfo({
                imageHash:    imageHash,
                name:         artName,
                description:  artDesc,
                maxEditions:  editions,
                editionGroupId: tokenUnique
            });

            mintedIds[i]              = tokenId;
            _tokenCollections[tokenId] = collectionId;
            _tokensByCollection[collectionId].push(tokenId);
            _mintDates[tokenId]        = block.timestamp;
            tokenCreator[tokenId]      = msg.sender;
            lastMintedTokenId          = tokenId;
            _totalSupply++;

            emit NFTMinted(tokenId, msg.sender, imageHash, editions);
        }

        _registerEditions(tokenUnique, mintedIds);
    }

    // =========================================================================
    // TOKEN URI  (100% on-chain)
    // =========================================================================

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        require(address(artImageStorage) != address(0), "ArtImageStorage not set");

        if(address(files) != address(0)) return string.concat("rescoe:1:", Strings.toHexString(address(files)), ":", Strings.toHexString(uint256(content[tokenId]),32));
        ArtworkInfo storage info = _artworks[tokenId];

        // Edition number within the group
        uint256 edition = 0;
        uint256[] storage group = _editionGroupMembers[info.editionGroupId];
        for (uint256 i = 0; i < group.length; i++) {
            if (group[i] == tokenId) { edition = i + 1; break; }
        }
        if (edition == 0) edition = 1; // fallback

        return artImageStorage.generateTokenURI(
            info.imageHash,
            info.name,
            info.description,
            tokenCreator[tokenId],
            tokenId,
            edition,
            info.maxEditions
        );
    }

    // =========================================================================
    // SALE FLOW  (identical to ArtNFT)
    // =========================================================================

    function listNFTForSale(uint256 tokenId, uint256 price) external {
        require(ownerOf(tokenId) == msg.sender, "Not owner");
        require(price > 0, "Price must be > 0");
        _tokenPrices[tokenId]  = price;
        _tokenForSale[tokenId] = true;
        emit NFTListedForSale(tokenId, price);
    }

    function removeNFTFromSale(uint256 tokenId) external {
        require(ownerOf(tokenId) == msg.sender, "Not owner");
        _tokenForSale[tokenId] = false;
        emit NFTRemovedFromSale(tokenId);
    }

    function _beforeTokenTransfer(address from,address to,uint id,uint size) internal override {
        super._beforeTokenTransfer(from,to,id,size);
        delete _tokenForSale[id];
        delete _tokenPrices[id];
    }

    function pay(address recipient,uint amount) private {
        if (amount == 0) return;
        (bool ok,) = payable(recipient).call{value:amount}("");
        require(ok,"Transfer refused");
    }

    event SaleSplit(uint indexed id,address indexed seller,address indexed buyer,uint price,uint association,uint artistNet,uint sellerNet,uint extras);

    function buyNFT(uint256 tokenId) external payable nonReentrant {
        require(_tokenForSale[tokenId], "Not for sale");
        uint256 price = _tokenPrices[tokenId];
        require(msg.value >= price, "Insufficient funds");

        address seller = ownerOf(tokenId);
        require(seller != msg.sender, "Cannot buy own NFT");

        _tokenForSale[tokenId] = false;
        _tokenPrices[tokenId]  = 0;

        // Same primary and secondary schedule as ArtNFT V1 and HaikuEditions.
        address artist = tokenCreator[tokenId];
        bool primary = seller == artist;
        uint sellerNet = primary ? 0 : price * 90 / 100;
        uint pool = price - sellerNet;
        uint assocFee = pool * (primary ? 10 : 30) / 100;
        uint artistPool = pool - assocFee;
        uint extraTotal;
        uint points = price * 1000 / 1 ether;
        uint left = points;
        uint assocPoints = points * assocFee / price;
        left -= assocPoints;
        _safeTransfer(seller, msg.sender, tokenId, "");
        RescollectionContract.addPendingPoints(associationAddress,assocPoints);
        for(uint i; i < extraRecipients.length; ++i) {
            uint cut = artistPool * extraPercents[i] / 100;
            if(primary && cut > artistPool/2) cut = artistPool/2;
            uint pts = points * cut / price;
            left -= pts;
            RescollectionContract.addPendingPoints(extraRecipients[i],pts);
            extraTotal += cut;
            pay(extraRecipients[i],cut);
        }
        RescollectionContract.addPendingPoints(artist,left);
        pay(associationAddress,assocFee);
        pay(seller,sellerNet);
        pay(artist,artistPool - extraTotal);
        pay(msg.sender,msg.value - price);
        emit SaleSplit(tokenId,seller,msg.sender,price,assocFee,artistPool-extraTotal,sellerNet,extraTotal);

        _saleDates[tokenId]        = block.timestamp;
        _lastSalePrice[tokenId]    = price;
        _transactionCounts[tokenId]++;

        emit NFTSold(tokenId, msg.sender, price);
    }

    // =========================================================================
    // VIEWS  (same as ArtNFT for frontend compatibility)
    // =========================================================================

    function _getCollectionMaxSupplyFallback() external view returns (uint256) {
        return _maxSupplyFallback;
    }

    function totalSupply() external view returns (uint256) {
        return _totalSupply;
    }

    function getLastMintedTokenId() external view returns (uint256) {
        return lastMintedTokenId;
    }

    function getTokensByCollection(uint256 colId) external view returns (uint256[] memory) {
        return _tokensByCollection[colId];
    }

    function getTokenFullDetails(uint256 tokenId) external view returns (
        address owner_,
        uint256 price_,
        bool    forSale_,
        uint256 mintDate_,
        uint256 saleDate_,
        uint256 lastPrice_,
        uint256 txCount_,
        uint256 colId_
    ) {
        owner_    = ownerOf(tokenId);
        price_    = _tokenPrices[tokenId];
        forSale_  = _tokenForSale[tokenId];
        mintDate_ = _mintDates[tokenId];
        saleDate_ = _saleDates[tokenId];
        lastPrice_ = _lastSalePrice[tokenId];
        txCount_  = _transactionCounts[tokenId];
        colId_    = _tokenCollections[tokenId];
    }

    function getArtworkInfo(uint256 tokenId) external view returns (
        bytes32 imageHash,
        string memory name,
        string memory description,
        uint256 maxEditions
    ) {
        ArtworkInfo storage info = _artworks[tokenId];
        return (info.imageHash, info.name, info.description, info.maxEditions);
    }

    // -------------------------------------------------------------------------
    // Internal
    // -------------------------------------------------------------------------

    function _registerEditions(uint256 groupId, uint256[] memory tokenIds) internal {
        for (uint256 i = 0; i < tokenIds.length; i++) {
            _editionGroup[tokenIds[i]] = groupId;
            _editionGroupMembers[groupId].push(tokenIds[i]);
        }
    }
}
