// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "./HaikuEditions.sol";
import "./ICollectionFactory.sol";


contract PoetryFactory is Ownable{
    /* ------------------------------------------------------------------------
       EVENTS
    ------------------------------------------------------------------------ */
    event CollectionCreated(
        uint256 indexed collectionId,
        address indexed creator,
        address collection,
        string name,
        string collectionType
    );
    event CollectionConfigured(
        address indexed user,
        string name,
        uint256 maxSupply,
        address[] collaborators,
        uint256[] percents
    );
    event AdhesionContractUpdated(address oldAddress, address newAddress);
    //event OwnershipTransferred(address oldOwner, address newOwner);
    event AuthorizedCallersUpdated(address resCollections, address masterFactory);

    /* ------------------------------------------------------------------------
       STORAGE
    ------------------------------------------------------------------------ */
    //address public owner;
    address public adhesionContractAddress;
    address public associationAddr;

    address[] public collections;

    struct CollectionConfig {
        uint256 maxSupply;
        address[] collaborators;
        uint256[] percents;
        bool exists;
    }

    mapping(address => mapping(string => CollectionConfig)) private collectionConfigs;

    /* ------------------------------------------------------------------------
       MODIFIERS & AUTH
    ------------------------------------------------------------------------ */
    /*
    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }
*/
    address public resCollectionsAuthorized;
    address public masterFactoryAuthorized;

    /* ------------------------------------------------------------------------
       CONSTRUCTOR
    ------------------------------------------------------------------------ */
    constructor(address initialOwner, address _adhesion, address _association) {
        require(_adhesion != address(0), "Invalid adhesion address");
        require(_association != address(0), "Invalid association address");
        transferOwnership(initialOwner);

        //owner = initialOwner;
        adhesionContractAddress = _adhesion;
        associationAddr = _association;
    }

    /* ------------------------------------------------------------------------
       OWNER : SET AUTHORIZED CALLERS (1 FOIS après déploiement)
    ------------------------------------------------------------------------ */
    function setAuthorizedCallers(
        address _resCollections,
        address _masterFactory
    ) external onlyOwner {
        require(_resCollections != address(0), "Invalid ResCollections");
        require(_masterFactory != address(0), "Invalid MasterFactory");

        resCollectionsAuthorized = _resCollections;
        masterFactoryAuthorized = _masterFactory;

        emit AuthorizedCallersUpdated(_resCollections, _masterFactory);
    }

    /* ------------------------------------------------------------------------
       CONFIGURATION DE COLLECTION (USER-SCOPED)
    ------------------------------------------------------------------------ */
    function configureCollection(
        string calldata name,
        uint256 maxSupply,
        address[] calldata collaborators,
        uint256[] calldata percents
    ) external {
        require(bytes(name).length > 0, "Empty name");
        require(maxSupply > 0, "Invalid maxSupply");
        require(collaborators.length == percents.length, "Length mismatch");

        uint256 sum;
        for (uint256 i; i < percents.length; i++) {
            require(collaborators[i] != address(0));
            sum += percents[i];
        }
        require(sum <= 90, "Allocation too high");

        collectionConfigs[msg.sender][name] = CollectionConfig({
            maxSupply: maxSupply,
            collaborators: collaborators,
            percents: percents,
            exists: true
        });

        emit CollectionConfigured(
            msg.sender,
            name,
            maxSupply,
            collaborators,
            percents
        );
    }

    /* ------------------------------------------------------------------------
       CRÉATION D'UNE COLLECTION
    ------------------------------------------------------------------------ */
    function createDynamicCollection(
        string calldata name,
        string calldata collectionType,
        address user,
        uint256 collectionId
    ) external returns (address) {
        require(user != address(0), "User address cannot be zero");
        require(
            msg.sender == resCollectionsAuthorized ||
            msg.sender == masterFactoryAuthorized,
            "Unauthorized caller - call setAuthorizedCallers()"
        );

        CollectionConfig memory cfg = collectionConfigs[user][name];
        require(cfg.exists, "Collection not configured");

        require(cfg.collaborators.length == cfg.percents.length, "Length mismatch");
        uint256 totalPercent;
        for (uint256 i; i < cfg.percents.length; i++) {
            totalPercent += cfg.percents[i];
        }
        require(totalPercent <= 100, "Total percent too high");

        string memory symbol = _generateSymbol(name);

        HaikuEditions newCollection = new HaikuEditions(
            user,
            name,
            symbol,
            collectionId,
            collectionType,
            adhesionContractAddress,
            associationAddr,
            100, // part association
            cfg.maxSupply,
            cfg.collaborators,
            cfg.percents
        );

        collections.push(address(newCollection));

        // 🔒 Nettoyage one-shot : la config est consommée
        delete collectionConfigs[user][name];

        emit CollectionCreated(
            collectionId,
            user,
            address(newCollection),
            name,
            collectionType
        );

        ICollectionFactory(resCollectionsAuthorized).registerCollection(address(newCollection));

        return address(newCollection);
    }

    /* ------------------------------------------------------------------------
       VIEWS
    ------------------------------------------------------------------------ */
    function getCollections() external view returns (address[] memory) {
        return collections;
    }

    function getUserCollectionConfig(
        address user,
        string calldata name
    ) external view returns (
        uint256 maxSupply,
        address[] memory collaborators,
        uint256[] memory percents,
        bool exists
    ) {
        CollectionConfig memory cfg = collectionConfigs[user][name];
        return (
            cfg.maxSupply,
            cfg.collaborators,
            cfg.percents,
            cfg.exists
        );
    }

    /* ------------------------------------------------------------------------
       UTILS
    ------------------------------------------------------------------------ */
    function _generateSymbol(string memory name) internal pure returns (string memory) {
        bytes memory b = bytes(name);
        if (b.length < 2) return "XX";
        return string(abi.encodePacked(b[0], b[1]));
    }

    /* ------------------------------------------------------------------------
       OWNER FUNCTIONS
    ------------------------------------------------------------------------ */
    /*
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Zero address");
        address old = owner;
        owner = newOwner;
        emit OwnershipTransferred(old, newOwner);
    }
*/
    function updateAdhesionContract(address newAddr) external onlyOwner {
        require(newAddr != address(0), "Zero address");
        address old = adhesionContractAddress;
        adhesionContractAddress = newAddr;
        emit AdhesionContractUpdated(old, newAddr);
    }
}
