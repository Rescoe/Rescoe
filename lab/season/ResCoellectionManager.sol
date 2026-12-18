// SPDX-License-Identifier: MIT

pragma solidity ^0.8.27;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";
import "./ICollectionFactory.sol";
import "./IReward.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";


interface IPaid {
    function getTokensByOwner(address user) external view returns(uint256[] memory);
    function getRemainingMembershipTime(uint256 tokenId) external view returns(uint256);
    function paid(uint256 tokenId) external view returns(bool);
}
interface IMasterFactory {
    function collectionFactories(string calldata _type) external view returns (address);
}

/// @notice Interface minimale vers ArtImageStorage pour lire les images de couverture.
interface IArtImageStorage {
    function hasImage(bytes32 imageHash) external view returns (bool);
    function getImage(bytes32 imageHash) external view returns (string memory);
}

contract ResCoellectionManager is Ownable, ReentrancyGuard {

/// @notice Metadonnees d'une collection 100% on-chain — plus d'IPFS.
struct Collection {
    uint256 id;
    string  name;              // mutable par le createur ou l'admin
    string  description;       // mutable par le createur ou l'admin
    string  collectionType;    // immuable (Art, Poesie, etc.)
    address creator;           // immuable
    address collectionAddress; // contrat NFT deploye, immuable
    bytes32 coverImageHash;    // ref vers ArtImageStorage (mutable)
    uint256 createdAt;         // timestamp de creation, immuable
    bool    isActive;
    bool    isFeatured;
}


    mapping(uint256 => Collection) public collections;
    mapping(string => bool) public allowedCollectionTypes;
    mapping(address => bool) public authorizedCollections; // O(1) !


    address public admin;
    function _transferOwnership(address next) internal override {
        super._transferOwnership(next);
        admin = next;
    }
    function paidMember(address user) external view returns(bool) { return checkAdhesionToCreate(user); }

    /// @notice Adresse d'ArtImageStorage — pour lire les images de couverture on-chain.
    address public artImageStorage;

    // Variables

    using Counters for Counters.Counter;

    uint256 private _totalMinted;
    uint256 private _totalCollectionMinted;

    mapping(address => address[]) public _userCollectionsAddress;

    mapping(address => uint256) private _userCollections;
    mapping(address => uint256[]) private _userCollectionIds;

    mapping(uint256 => string) private _collections;

    // Legacy : conserve les URIs IPFS des collections creees avant la migration on-chain.
    // Pour les nouvelles collections, ce mapping reste vide — les donnees sont dans Collection.
    mapping(uint256 => string) private _collectionURIs;

    address public factoryContractAddress;

    address[] public adhesionContracts;
    uint256 public activeAdhesionIndex;


    //IReward public adhesionContract;

event CollectionCreated(
    address indexed user,
    uint256 indexed collectionId,
    string name,
    string collectionType,
    address collectionAddress
);
event CollectionMetadataUpdated(uint256 indexed collectionId, string name, string description);
event CollectionCoverUpdated(uint256 indexed collectionId, bytes32 coverImageHash);
event ArtImageStorageSet(address indexed storageAddr);


    // ✅ NOUVEAU : Centralisation points
    mapping(address => uint256) public pendingRewardPoints; // user => points totaux
    address public rewardRelayer; // futur relayer

    event PointsPending(address indexed user, uint256 points);
    event PointsReadyForRelayer(address indexed user, uint256 points);

        // Événements

    event CollectionUpdated(uint256 indexed collectionId, string newName, string newUri);
    event CollectionFeatured(uint256 indexed collectionId, bool isFeatured);


    event CollectionTypeAdded(string collectionType);
    event CollectionTypeRemoved(string collectionType);
    event CollectionAuthorized(address indexed collectionAddress);

    event PointsDistributed(address indexed user, uint256 points);


/*
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }
*/
    constructor(address initialOwner, address  _factoryContractAddress) {
        require(block.chainid == 31337 || block.chainid == 84532);
        admin = initialOwner;
        transferOwnership(initialOwner);

        allowedCollectionTypes["Art"] = true;
        allowedCollectionTypes["Poesie"] = true;
        _totalCollectionMinted = 0;
        factoryContractAddress = _factoryContractAddress; // Initialise l'adresse de la factory

    }

function addAdhesionContract(address _adhesionContract) public onlyOwner {
    require(_adhesionContract != address(0), "Zero address");

    for(uint256 i; i < adhesionContracts.length; i++) require(adhesionContracts[i] != _adhesionContract);
    adhesionContracts.push(_adhesionContract);

    // ✅ le dernier devient actif
    activeAdhesionIndex = adhesionContracts.length - 1;
}


function setActiveAdhesionIndex(uint256 index) external onlyOwner {
    require(index < adhesionContracts.length, "Invalid index");
    activeAdhesionIndex = index;
}


        // Fonction pour mettre à jour l'adresse de la factory
    function updateFactoryAddress(address newFactoryAddress) external {
        require(msg.sender == admin, "Seul l'admin peut changer l'adresse de la factory");
        factoryContractAddress = newFactoryAddress;
    }

    /// @notice Configure l'adresse d'ArtImageStorage pour les images de couverture on-chain.
    function setArtImageStorage(address _artImageStorage) external onlyOwner {
        require(_artImageStorage != address(0), "Adresse invalide");
        artImageStorage = _artImageStorage;
        emit ArtImageStorageSet(_artImageStorage);
    }

    // ✅ ADMIN : Set relayer
    function setRewardRelayer(address _relayer) external onlyOwner {
        rewardRelayer = _relayer;
    }

modifier factoryAuthorized() {
    require(
        msg.sender == owner() ||
        msg.sender == factoryContractAddress ||  // MasterFactory
        // ✅ AJOUTEZ ÇA : ArtFactory (via MasterFactory)
        IMasterFactory(factoryContractAddress).collectionFactories("Art") == msg.sender ||
        IMasterFactory(factoryContractAddress).collectionFactories("Poesie") == msg.sender,
        "Not authorized factory"
    );
    _;
}

function getActiveAdhesion() public view returns (IReward) {
    require(adhesionContracts.length > 0, "No adhesion contract");
    address target = adhesionContracts[activeAdhesionIndex];
    require(target != address(0), "Invalid adhesion");
    return IReward(target);
}



        function registerCollection(address collectionAddr) external factoryAuthorized {  // external !
            authorizedCollections[collectionAddr] = true;
            emit CollectionAuthorized(collectionAddr);
        }


    // ✅ TES Collections appellent ÇA (ArtNFT, Poesie, etc.)
    function addPendingPoints(address user, uint256 points) external {
        // Vérif : seule tes factories/collections
        require(authorizedCollections[msg.sender], "Unauthorized collection");

        pendingRewardPoints[user] += points;
        emit PointsPending(user, points);
    }

    // ✅ VIEW pour app
    function getPendingPoints(address user) external view returns (uint256) {
        return pendingRewardPoints[user];
    }

    // ✅ Relayer transite
function distributeToAdhesion(address user) external {
    require(msg.sender == rewardRelayer, "Only relayer");

    uint256 points = pendingRewardPoints[user];
    require(points > 0, "No points");

    pendingRewardPoints[user] = 0;

    getActiveAdhesion().mettreAJourPoints(user, points);

    emit PointsDistributed(user, points);
}


uint256 public constant POINT_PRICE = 0.0001 ether;

event PointReceiptsWithdrawn(address indexed recipient, uint256 amount);

function withdrawPointReceipts() external onlyOwner nonReentrant {
    uint256 amount = address(this).balance;
    require(amount > 0);
    address recipient = owner();
    (bool sent,) = payable(recipient).call{value:amount}("");
    require(sent);
    emit PointReceiptsWithdrawn(recipient, amount);
}

event PointsPurchased(address indexed user, uint256 points, uint256 ethSpent);
event PendingPointsClaimed(address indexed user, uint256 points);

// 1. USER achète points → pending
function buyPendingPoints(uint256 pointsAmount) external payable nonReentrant {
    require(pointsAmount > 0, "Zero points");
    uint256 ethRequired = pointsAmount * POINT_PRICE;
    require(msg.value >= ethRequired, "Insufficient ETH");

    pendingRewardPoints[msg.sender] += pointsAmount;
    emit PointsPending(msg.sender, pointsAmount);
    emit PointsPurchased(msg.sender, pointsAmount, ethRequired);

    uint256 excess = msg.value - ethRequired;
    if (excess > 0) {
        (bool ok,) = payable(msg.sender).call{value:excess}("");
        require(ok);
    }
}

// 2. USER claim → rewards finaux
function claimPendingToRewards() external {
    uint256 points = pendingRewardPoints[msg.sender];
    require(points > 0, "No pending points");

    pendingRewardPoints[msg.sender] = 0;
    getActiveAdhesion().mettreAJourPoints(msg.sender, points);

    emit PendingPointsClaimed(msg.sender, points);
}


    // Modifier les fonctions pour inclure les événements
function addCollectionType(string memory collectionType) public onlyOwner { //OnlyAdmin public onlyAdmin {
    require(!allowedCollectionTypes[collectionType], "Collection type already exists");
    allowedCollectionTypes[collectionType] = true;
    emit CollectionTypeAdded(collectionType);
}

function removeCollectionType(string memory collectionType) public onlyOwner { //OnlyAdmin public onlyAdmin {
    require(allowedCollectionTypes[collectionType], "Collection type does not exist");
    allowedCollectionTypes[collectionType] = false;
    emit CollectionTypeRemoved(collectionType);
}

    function checkAdhesionToCreate(address user) internal view returns (bool) {
        for (uint256 i = 0; i < adhesionContracts.length; i++) {
            IPaid member = IPaid(adhesionContracts[i]);
            uint256[] memory ids = member.getTokensByOwner(user);
            for (uint256 j; j < ids.length; ++j) {
                if (member.paid(ids[j]) && member.getRemainingMembershipTime(ids[j]) > 0) return true;
            }
        }
        return false; // Pas d'adhésion valide
    }

    function canPublish(address user, uint256 id) external view returns(bool) {
        Collection storage c = collections[id];
        return c.collectionAddress == msg.sender && c.creator == user && c.isActive && checkAdhesionToCreate(user);
    }
    function adhesionContractCount() external view returns(uint256){ return adhesionContracts.length; }

    function checkUserAdhesionNumber(address user) public view returns (uint256) {
        uint256 totalRewardPoints = 0;
        for (uint256 i = 0; i < adhesionContracts.length; i++) {
            IReward contractAddress = IReward(adhesionContracts[i]);
            totalRewardPoints += contractAddress.rewardPoints(user);
        }
        return totalRewardPoints/5;
    }

  /**
   * @notice Cree une collection 100% on-chain — plus d'IPFS.
   * @param name            Nom de la collection (mutable apres creation).
   * @param description     Description de la collection (mutable).
   * @param collectionType  Type : "Art", "Poesie", etc.
   *
   * L'image de couverture peut etre ajoutee apres creation via updateCollectionCover().
   * Elle doit avoir ete uploadee dans ArtImageStorage au prealable.
   */
  function createCollection(
    string memory name,
    string memory description,
    string memory collectionType
) public {

    address user = msg.sender;

    bool AdhesionValide = checkAdhesionToCreate(msg.sender);
    require(AdhesionValide, "User is no more adherent");

    uint256 userAdhesionBalance = checkUserAdhesionNumber(msg.sender);
    require(allowedCollectionTypes[collectionType], "Invalid collection type");

    uint256 userCollectionCount = _userCollections[msg.sender];
    require(userAdhesionBalance > userCollectionCount, "User must have more adhesion tokens than collections");

    uint256 collectionId = _totalCollectionMinted;

    address newCollectionAddress = ICollectionFactory(factoryContractAddress).createDynamicCollection(
        name, collectionType, user, collectionId
    );

    // Stocker toutes les metadonnees on-chain — pas d'URI IPFS
    require(newCollectionAddress.code.length > 0);
    authorizedCollections[newCollectionAddress] = true;
    collections[collectionId] = Collection({
        id:               collectionId,
        name:             name,
        description:      description,
        collectionType:   collectionType,
        creator:          msg.sender,
        collectionAddress: newCollectionAddress,
        coverImageHash:   bytes32(0), // Aucune image de couverture au depart
        createdAt:        block.timestamp,
        isActive:         true,
        isFeatured:       false
    });

    _userCollections[msg.sender]++;
    _userCollectionIds[msg.sender].push(collectionId);
    _userCollectionsAddress[msg.sender].push(newCollectionAddress);
    _collections[collectionId] = name;
    _totalCollectionMinted++;

    emit CollectionCreated(msg.sender, collectionId, name, collectionType, newCollectionAddress);
}

  /**
   * @notice Met a jour le nom et la description d'une collection.
   * Seul le createur ou l'admin peut modifier.
   */
  function updateCollectionMetadata(
    uint256 collectionId,
    string calldata newName,
    string calldata newDescription
  ) external {
    require(
      msg.sender == collections[collectionId].creator || msg.sender == admin,
      "Non autorise"
    );
    require(collections[collectionId].collectionAddress != address(0), "Collection inexistante");
    collections[collectionId].name        = newName;
    collections[collectionId].description = newDescription;
    _collections[collectionId] = newName;
    emit CollectionMetadataUpdated(collectionId, newName, newDescription);
  }

  /**
   * @notice Definit ou met a jour l'image de couverture d'une collection.
   * L'image doit avoir ete uploadee et finalisee dans ArtImageStorage au prealable.
   * @param coverImageHash  keccak256 du contenu GIF/JPEG dans ArtImageStorage.
   */
  function updateCollectionCover(uint256 collectionId, bytes32 coverImageHash) external {
    require(
      msg.sender == collections[collectionId].creator || msg.sender == admin,
      "Non autorise"
    );
    require(collections[collectionId].collectionAddress != address(0), "Collection inexistante");
    // Verifier que l'image existe bien dans ArtImageStorage
    if (artImageStorage != address(0)) {
      require(IArtImageStorage(artImageStorage).hasImage(coverImageHash), "Image non finalisee dans ArtImageStorage");
    }
    collections[collectionId].coverImageHash = coverImageHash;
    emit CollectionCoverUpdated(collectionId, coverImageHash);
  }



// Fonction de création de collection pour l'administrateur (sans URI — on-chain)
function createAdminCollection(
    address user,
    string memory collectionName,
    string memory description,
    string memory collectionType
) public onlyOwner {
    require(allowedCollectionTypes[collectionType], "Invalid collection type");

    uint256 collectionId = _totalCollectionMinted;

    address newCollectionAddress = ICollectionFactory(factoryContractAddress).createDynamicCollection(
        collectionName, collectionType, user, collectionId
    );

    require(newCollectionAddress.code.length > 0);
    authorizedCollections[newCollectionAddress] = true;
    collections[collectionId] = Collection({
        id:               collectionId,
        name:             collectionName,
        description:      description,
        collectionType:   collectionType,
        creator:          user,
        collectionAddress: newCollectionAddress,
        coverImageHash:   bytes32(0),
        createdAt:        block.timestamp,
        isActive:         true,
        isFeatured:       false
    });

    _userCollections[user]++;
    _userCollectionIds[user].push(collectionId);
    _userCollectionsAddress[user].push(newCollectionAddress);
    _collections[collectionId] = collectionName;
    _totalCollectionMinted++;

    emit CollectionCreated(user, collectionId, collectionName, collectionType, newCollectionAddress);
}

    /**
     * @notice Legacy — conserve la compatibilite avec les contrats existants.
     * Pour les nouvelles collections, retourne "" (les donnees sont dans Collection.description).
     * Pour les anciennes, retourne l'URI IPFS stockee avant la migration.
     */
    function updateCollection(uint256 collectionId, string memory newName, string memory newUri) public {
        require(msg.sender == collections[collectionId].creator || msg.sender == admin, "Only creator or admin");
        collections[collectionId].name = newName;
        _collections[collectionId]     = newName;
        _collectionURIs[collectionId]  = newUri; // Legacy uniquement
        emit CollectionUpdated(collectionId, newName, newUri);
    }

    /**
     * @notice Retourne l'URI IPFS legacy. Vide pour les nouvelles collections on-chain.
     * Utiliser getCollectionDescription() et getCollectionImage() pour les nouvelles collections.
     */
    function getCollectionURI(uint256 collectionId) public view returns (string memory) {
        return _collectionURIs[collectionId];
    }

    /// @notice Retourne la description on-chain d'une collection.
    function getCollectionDescription(uint256 collectionId) external view returns (string memory) {
        return collections[collectionId].description;
    }

    /**
     * @notice Retourne l'image de couverture d'une collection depuis ArtImageStorage.
     * Retourne "" si aucune image n'a ete configuree ou si ArtImageStorage n'est pas defini.
     */
    function getCollectionImage(uint256 collectionId) external view returns (string memory) {
        bytes32 h = collections[collectionId].coverImageHash;
        if (h == bytes32(0) || artImageStorage == address(0)) return "";
        return IArtImageStorage(artImageStorage).getImage(h);
    }

    /// @notice Retourne le hash de l'image de couverture (bytes32) pour resolution cote client.
    function getCollectionCoverHash(uint256 collectionId) external view returns (bytes32) {
        return collections[collectionId].coverImageHash;
    }


    // Mettre une collection en avant
    function featureCollection(uint256 collectionId, bool isFeatured) public onlyOwner { //OnlyAdmin public onlyAdmin {
        collections[collectionId].isFeatured = isFeatured;
        emit CollectionFeatured(collectionId, isFeatured);
    }

    // Fonction pour obtenir les collections par utilisateur
    function getCollectionsByUser(address user) public view returns (Collection[] memory) {
        uint256 count = 0;
        for (uint256 i = 0; i < _totalCollectionMinted; i++) {
            if (collections[i].creator == user) {
                count++;
            }
        }

        Collection[] memory userCollections = new Collection[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < _totalCollectionMinted; i++) {
            if (collections[i].creator == user) {
                userCollections[index] = collections[i];
                index++;
            }
        }

        return userCollections;
    }

    // Fonction pour récupérer des collections d'un type spécifique entre deux IDs
    function getCollectionsByType(string memory collectionType, uint256 startId, uint256 endId) public view returns (Collection[] memory) {
        require(allowedCollectionTypes[collectionType], "Invalid collection type");
        require(startId < endId && endId < _totalCollectionMinted, "ID range is invalid");

        uint256 count = 0;
        for (uint256 i = startId; i <= endId; i++) {
            if (keccak256(abi.encodePacked(collections[i].collectionType)) == keccak256(abi.encodePacked(collectionType))) {
                count++;
            }
        }

        Collection[] memory filteredCollections = new Collection[](count);
        uint256 index = 0;
        for (uint256 i = startId; i <= endId; i++) {
            if (keccak256(abi.encodePacked(collections[i].collectionType)) == keccak256(abi.encodePacked(collectionType))) {
                filteredCollections[index] = collections[i];
                index++;
            }
        }

        return filteredCollections;
    }

    // Fonction de pagination pour récupérer les collections
    function getCollectionsPaginated(uint256 startId, uint256 limit) public view returns (Collection[] memory) {
        uint256 total = _totalCollectionMinted;
        require(startId < total, "Start ID out of range");

        uint256 endId = startId + limit > total ? total : startId + limit;
        Collection[] memory paginatedCollections = new Collection[](endId - startId);

        for (uint256 i = startId; i < endId; i++) {
            paginatedCollections[i - startId] = collections[i];
        }

        return paginatedCollections;
    }


/// @notice Retourne les donnees completes d'une collection (compat + nouveaux champs).
function getCollection(uint256 collectionId) external view returns (
    uint256 id,
    string memory name,
    string memory collectionType,
    address creator,
    address collectionAddress,
    bool isActive,
    bool isFeatured
) {
    Collection storage c = collections[collectionId];
    return (c.id, c.name, c.collectionType, c.creator, c.collectionAddress, c.isActive, c.isFeatured);
}

/// @notice Retourne les metadonnees on-chain completes d'une collection.
function getCollectionFull(uint256 collectionId) external view returns (
    uint256 id,
    string memory name,
    string memory description,
    string memory collectionType,
    address creator,
    address collectionAddress,
    bytes32 coverImageHash,
    uint256 createdAt,
    bool isActive,
    bool isFeatured
) {
    Collection storage c = collections[collectionId];
    return (
        c.id, c.name, c.description, c.collectionType,
        c.creator, c.collectionAddress, c.coverImageHash,
        c.createdAt, c.isActive, c.isFeatured
    );
}

// Fonction pour obtenir le nombre total de nft minté et de collections créées (compteur global)
    function getTotalCollectionsMinted() public view returns (uint256) {
        return (_totalCollectionMinted);
    }

    // Fonction pour savoir combien de collections l'utilisateur peut encore créer
function getRemainingCollections(address user) public view returns (uint256) {
    uint256 userAdhesionBalance = checkUserAdhesionNumber(user);
    uint256 userCollectionCount = _userCollections[user];

    // Calcul du nombre de collections restantes que l'utilisateur peut créer
    if (userAdhesionBalance > userCollectionCount) {
        return userAdhesionBalance - userCollectionCount;
    } else {
        return 0;  // L'utilisateur ne peut pas créer plus de collections
    }
}



    // Fonction pour obtenir le nombre de collections créées par une adresse
function getNumberOfCollectionsByUser(address user) public view returns (uint256) {
    return _userCollections[user];
}


function setCollectionActiveStatus(uint256 collectionId, bool status) public {
    require(msg.sender == owner() || msg.sender == admin, "Not authorized");
    require(collections[collectionId].collectionAddress != address(0), "Collection does not exist");

    collections[collectionId].isActive = status;
}





}
