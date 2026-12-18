// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;
import "./ArtNFTV2.sol";

contract SeasonFactory is Ownable {
    address public immutable registry;
    address public immutable fund;
    address public immutable images;
    address public immutable archive;
    mapping(string => address) public collectionFactories;

    struct Config {
        uint supply;
        address[] recipients;
        uint[] shares;
    }
    mapping(address => mapping(string => Config)) private configs;
    event FactoryUpdated(string kind,address target);
    event CollectionCreated(address indexed creator,address collectionAddress,string collectionType,string name);

    constructor(address admin,address manager,address treasury,address artStore,address fileStore,address poetry){
        require(block.chainid == 31337 || block.chainid == 84532);
        require(manager.code.length > 0 && treasury != address(0) && artStore.code.length > 0 && fileStore.code.length > 0 && poetry.code.length > 0);
        transferOwnership(admin);
        registry = manager;
        fund = treasury;
        images = artStore;
        archive = fileStore;
        collectionFactories["Poesie"] = poetry;
        collectionFactories["Art"] = address(this);
        collectionFactories["Generative"] = address(this);
    }

    function updateFactory(string calldata kind,address target) external onlyOwner {
        require(target.code.length > 0);
        collectionFactories[kind] = target;
        emit FactoryUpdated(kind,target);
    }

    function configureCollection(string calldata name,uint supply,address[] calldata recipients,uint[] calldata shares) external {
        require(bytes(name).length > 0 && supply > 0 && recipients.length == shares.length);
        uint sum;
        for(uint i; i<shares.length; ++i) {
            require(recipients[i] != address(0));
            sum += shares[i];
        }
        require(sum <= 90);
        configs[msg.sender][name] = Config(supply,recipients,shares);
    }

    function createDynamicCollection(string calldata name,string calldata kind,address creator,uint id) external returns(address collection){
        require(msg.sender == registry,"Registry only");
        address target = collectionFactories[kind];
        require(target != address(0));
        if(target != address(this)) {
            collection = ICollectionFactory(target).createDynamicCollection(name,kind,creator,id);
        } else {
            bool gen = keccak256(bytes(kind)) == keccak256("Generative");
            require(gen || keccak256(bytes(kind)) == keccak256("Art"));
            Config memory c = configs[creator][name];
            require(c.supply > 0,"Not configured");
            delete configs[creator][name];
            collection = address(new ArtNFTV2(creator,name,gen ? "GEN" : "ART",id,kind,registry,fund,10,c.supply,c.recipients,c.shares,gen ? archive : address(0),images));
        }
        emit CollectionCreated(creator,collection,kind,name);
    }
}
