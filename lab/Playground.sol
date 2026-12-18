// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable2Step.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

interface Files { function exists(bytes32 id) external view returns(bool); }
interface Membership {
    function getUserInfo(address who) external view returns(bool,string memory,string memory);
    function rewardPoints(address who) external view returns(uint256);
}

// Isolated trial. One immutable edition per project. No production registry writes.
contract Playground is ERC721, Ownable2Step, ReentrancyGuard {
    Files public immutable files;
    Membership public immutable membership;
    address public treasury;
    address public curator;
    address public attestor;
    uint256 public immutable commission;
    mapping(address => uint256) public validUntil;
    mapping(address => uint256) public created;
    mapping(bytes32 => uint256) public edition;
    mapping(uint256 => bytes32) public content;
    mapping(uint256 => address) public author;
    mapping(uint256 => uint256) public price;
    mapping(address => uint256) public credit;
    enum Review { None, Submitted, Accepted, Declined }
    mapping(uint256 => Review) public review;
    uint256 public count;
    event Published(uint256 indexed token, address indexed creator, bytes32 indexed file);
    event Reviewed(uint256 indexed token, Review state, address actor);
    event Sold(uint256 indexed token, address indexed seller, address indexed buyer, address recipient, uint256 gross, uint256 fee);
    event Paid(address indexed recipient, uint256 amount);
    event Roles(address treasury, address curator, address attestor);
    event Attested(address indexed artist, uint256 expiry);

    constructor(address admin, Files store, Membership members, address fund, address reviewer, address issuer, uint256 percent)
        ERC721("RESCOE Playground Test", "RPT") {
        require(block.chainid == 31337 || block.chainid == 84532);
        require(admin != address(0) && address(store).code.length > 0 && address(members).code.length > 0 && percent <= 100);
        files = store;
        membership = members;
        commission = percent;
        setRoles(fund, reviewer, issuer);
        _transferOwnership(admin);
    }
    function setRoles(address fund, address reviewer, address issuer) public onlyOwner {
        require(fund != address(0) && fund != reviewer && fund != issuer && (issuer == address(0) || issuer != reviewer));
        treasury = fund;
        curator = reviewer;
        attestor = issuer;
        emit Roles(fund,reviewer,issuer);
    }
    function attest(address artist, uint256 expiry) external {
        require(msg.sender == attestor && expiry <= block.timestamp + 365 days);
        validUntil[artist] = expiry;
        emit Attested(artist,expiry);
    }
    function publish(bytes32 file) external nonReentrant returns(uint256 id) {
        require(files.exists(file) && edition[file] == 0, "missing or published");
        if(validUntil[msg.sender] <= block.timestamp) {
            (bool active,,) = membership.getUserInfo(msg.sender);
            require(active, "expired");
        }
        require(membership.rewardPoints(msg.sender)/5 > created[msg.sender], "quota");
        created[msg.sender]++;
        id = ++count;
        edition[file] = id;
        content[id] = file;
        author[id] = msg.sender;
        _safeMint(msg.sender,id);
        emit Published(id,msg.sender,file);
    }
    function tokenURI(uint256 id) public view override returns(string memory) {
        _requireMinted(id);
        return string.concat("rescoe:1:",Strings.toHexString(address(files)),":",Strings.toHexString(uint256(content[id]),32));
    }
    function submit(uint256 id) external {
        require(author[id] == msg.sender && review[id] == Review.None);
        review[id] = Review.Submitted;
        emit Reviewed(id,review[id],msg.sender);
    }
    function decide(uint256 id,bool accept) external {
        require(msg.sender == curator && msg.sender != author[id] && review[id] == Review.Submitted);
        review[id] = accept ? Review.Accepted : Review.Declined;
        emit Reviewed(id,review[id],msg.sender);
    }
    function list(uint256 id,uint256 amount) external {
        require(ownerOf(id) == msg.sender);
        price[id] = amount;
    }
    function _beforeTokenTransfer(address from,address to,uint256 id,uint256 batch) internal override {
        super._beforeTokenTransfer(from,to,id,batch);
        delete price[id];
    }
    function buy(uint256 id,address expectedSeller) external payable nonReentrant {
        address seller = ownerOf(id);
        require(seller == expectedSeller && seller != msg.sender && msg.value > 0 && price[id] == msg.value);
        uint256 fee = msg.value * commission / 100;
        credit[treasury] += fee;
        credit[seller] += msg.value - fee;
        emit Sold(id,seller,msg.sender,treasury,msg.value,fee);
        _safeTransfer(seller,msg.sender,id,"");
    }
    function withdraw() external nonReentrant {
        uint256 value = credit[msg.sender];
        require(value > 0);
        delete credit[msg.sender];
        (bool ok,) = payable(msg.sender).call{value:value}("");
        require(ok);
        emit Paid(msg.sender,value);
    }
}

// Test receiver to distinguish rejection of ETH from an incorrect membership price.
contract RecipientFixture {
    bool public rejects = true;
    function allowPayment() external { rejects = false; }
    receive() external payable { require(!rejects); }
}

// Contract account fixture only. No production signers.
contract OfficeFixture {
    address immutable controller = msg.sender;
    function accept(Playground p) external {
        require(msg.sender == controller);
        p.acceptOwnership();
        p.setRoles(p.treasury(), address(0), address(0));
    }
}
