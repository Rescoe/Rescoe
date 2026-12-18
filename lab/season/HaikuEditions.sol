// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";
import "@openzeppelin/contracts/utils/Base64.sol";
import "@openzeppelin/contracts/utils/Strings.sol";
import "./ICollectionFactory.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

contract HaikuEditions is ERC721URIStorage, Ownable, ReentrancyGuard {
    using Counters for Counters.Counter;

    ICollectionFactory private RescollectionContract;

    uint256 public collectionId;
    string public collectionType;

    Counters.Counter private _tokenIdCounter;
    Counters.Counter private _HaikusUnique;



struct Transaction {
    address buyer;
    address seller;
    uint256 price;
    uint256 timestamp;
}

    // Struct pour encapsuler toutes les informations d'un haiku
struct OwnerInfo {
    address owner;
    uint256[] tokenIds; // Tableau d'IDs des tokens possédés par cet owner
}

struct Haiku {
    string haiku;
    address creator;
    uint256 totalEditions;
    uint256 pricePerEdition;
    uint256 editionsSold;
    OwnerInfo[] owners; // Tableau d'OwnerInfo pour stocker les propriétaires et leurs tokens
    uint256[] priceHistory;
    Transaction[] transactionHistory;
}


address public associationAddress;
uint8 public associationFeeSharePercent;
address[] public extraRecipients;
uint256[] public extraPercents;
uint256 private _maxSupplyFallback;


    mapping(uint256 => Haiku) public haikus; // Mapping de l'ID de haiku à la structure Haiku
    //mapping(uint256 => uint256) public haikuEditionsCount;
    mapping(uint256 => uint256) public haikuIdToTokenId;
    mapping(uint256 => uint256) public tokenIdToHaikuId;


    mapping(uint256 => uint256) private _tokenPrices;
    mapping(uint256 => bool) private _IstokenForSale;
    mapping(uint256 => uint256) private _mintDates;
    //mapping(uint256 => uint256) private _tokenCollections;
    mapping(uint256 => uint256[]) private _tokensByCollection;
    mapping(address => uint256) private _rewardPoints;

    mapping(uint256 => Transaction[]) private _transactionHistory;

    event NFTMinted(uint256 indexed tokenId, address indexed owner, string uri);
    event NFTListedForSale(uint256 indexed tokenId, uint256 price);
    event NFTSold(uint256 indexed tokenId, address buyer, uint256 price);
    event NFTRemoved(uint256 indexed tokenId);
    event RewardPointsCalculated(address indexed user, uint256 points);
constructor(
    address initialOwner,
    string memory collectionName,
    string memory collectionSymbol,
    uint256 _collectionId,
    string memory _collectionType,
    address _adhesionContractAddress,
    address _associationAddress,
    uint8 _associationFeeSharePercent,
    uint256 _maxSupply,
    address[] memory _extraRecipients,
    uint256[] memory _extraPercents
) ERC721(collectionName, collectionSymbol)/*Ownable(initialOwner)*/ {
    transferOwnership(initialOwner);

    collectionId = _collectionId;
    collectionType = _collectionType;
    RescollectionContract = ICollectionFactory(_adhesionContractAddress);
    associationAddress = _associationAddress;
    associationFeeSharePercent = _associationFeeSharePercent;

    require(_associationFeeSharePercent <= 100, "association share must be <=100");

    // Extra recipients validation
    require(_extraRecipients.length == _extraPercents.length, "extra arrays mismatch");
    uint256 totalExtra = 0;
    for (uint256 i = 0; i < _extraPercents.length; i++) {
        totalExtra += _extraPercents[i];
    }
    require(totalExtra <= 100, "extra percents too high");
    extraRecipients = _extraRecipients;
    extraPercents = _extraPercents;

    // Store maxSupply internally
    _maxSupplyFallback = _maxSupply;
}


 function mint(
    uint256 totalEditions,
    string memory haiku,
    uint256 pricePerEdition,
    uint256 editionsForSale
) external onlyOwner {
    require(IPublicationGate(address(RescollectionContract)).canPublish(msg.sender,collectionId), "Membership required");
    require(_tokenIdCounter.current() + totalEditions <= _maxSupplyFallback, "Max supply reached");
    require(editionsForSale == 0 || pricePerEdition > 0, "Zero sale");
    require(bytes(haiku).length > 0 && bytes(haiku).length <= 4096);
    require(totalEditions > 0 && totalEditions < 251, "Edition count invalid");
    require(editionsForSale <= totalEditions, "Sale editions cannot exceed total editions");

    uint256 newHaikusUnique = _HaikusUnique.current();
    uint256 firstTokenId = _tokenIdCounter.current();
    haikuIdToTokenId[newHaikusUnique] = firstTokenId;
    string memory safeHaiku = escapeJSONString(haiku);         // pour JSON (description)
    string memory svg = generateSVG(escapeXML(haiku));                    // pour IMAGE SVG

    for (uint256 i = 0; i < totalEditions; i++) {
        uint256 newTokenId = _tokenIdCounter.current();
        _mint(msg.sender, newTokenId);

        // Image = SVG encodé
        string memory image = string(
            abi.encodePacked(
                "data:image/svg+xml;base64,",
                Base64.encode(bytes(svg))
            )
        );

        // JSON metadata
        string memory json = string(
            abi.encodePacked(
                '{"name":"Haiku #',
                Strings.toString(newTokenId),
                '","description":"',
                safeHaiku,
                '","creator":"',
                Strings.toHexString(uint256(uint160(msg.sender)), 20),
                '","image":"',
                image,
                '"}'
            )
        );

        // URI finale
        string memory finalURI = string(
            abi.encodePacked(
                "data:application/json;base64,",
                Base64.encode(bytes(json))
            )
        );

        _setTokenURI(newTokenId, finalURI);

        _mintDates[newTokenId] = block.timestamp;
        _tokensByCollection[collectionId].push(newTokenId);

        // Initialisation du Haiku
        haikus[newHaikusUnique].haiku = haiku;
        haikus[newHaikusUnique].creator = msg.sender;
        haikus[newHaikusUnique].totalEditions = totalEditions;
        haikus[newHaikusUnique].pricePerEdition = editionsForSale > 0 ? pricePerEdition : 0;

        // Ajout de OwnerInfo
        bool ownerExists = false;
        for (uint256 j = 0; j < haikus[newHaikusUnique].owners.length; j++) {
            if (haikus[newHaikusUnique].owners[j].owner == msg.sender) {
                haikus[newHaikusUnique].owners[j].tokenIds.push(newTokenId);
                ownerExists = true;
                break;
            }
        }

        if (!ownerExists) {
            haikus[newHaikusUnique].owners.push(OwnerInfo({
                owner: msg.sender,
                tokenIds: new uint256[](1)
            }));
            haikus[newHaikusUnique].owners[haikus[newHaikusUnique].owners.length - 1].tokenIds[0] = newTokenId;
        }

        // Gestion des mises en vente
        if (editionsForSale > 0) {
            _tokenPrices[newTokenId] = pricePerEdition;
            _IstokenForSale[newTokenId] = true;
            haikus[newHaikusUnique].priceHistory.push(pricePerEdition);
            emit NFTListedForSale(newTokenId, pricePerEdition);
            editionsForSale--;
        } else {
            _IstokenForSale[newTokenId] = false;
        }

        tokenIdToHaikuId[newTokenId] = newHaikusUnique;

        emit NFTMinted(newTokenId, msg.sender, haiku);
        _tokenIdCounter.increment();


    }

    _HaikusUnique.increment();
}

function escapeXML(string memory text) private pure returns(string memory) {
    bytes memory b = bytes(text);
    bytes memory out = new bytes(b.length * 5);
    uint k;
    for(uint i; i < b.length; ++i){
        require(b[i] == "\n" || uint8(b[i]) >= 32);
        if (b[i] == "<" || b[i] == ">" || b[i] == "&") {
            bytes memory replacement = b[i] == "<" ? bytes("&lt;") : b[i] == ">" ? bytes("&gt;") : bytes("&amp;");
            for(uint j; j<replacement.length; ++j) out[k++] = replacement[j];
        } else out[k++] = b[i];
    }
    assembly ("memory-safe") { mstore(out,k) }
    return string(out);
}

function _beforeTokenTransfer(address from,address to,uint id,uint size) internal override {
    super._beforeTokenTransfer(from,to,id,size);
    delete _IstokenForSale[id];
    delete _tokenPrices[id];
}

function generateSVG(string memory haiku) internal pure returns (string memory) {
    // Convertir en bytes pour parcourir le texte
    bytes memory strBytes = bytes(haiku);

    string memory svgStart = '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500">'
                             '<rect width="100%" height="100%" fill="white"/>';

    string memory svgTextStart = '<text x="50%" font-size="18" text-anchor="middle" '
                                 'dominant-baseline="hanging" fill="black">';
    string memory svgContent = "";
    uint256 lineNumber = 0;

    bytes memory currentLine = new bytes(strBytes.length);
    uint256 currentLength = 0;

    for (uint256 i = 0; i < strBytes.length; i++) {
        if (strBytes[i] == "\n") {
            // Fin de ligne → flush dans <tspan>
            bytes memory line = new bytes(currentLength);
            for (uint256 j = 0; j < currentLength; j++) {
                line[j] = currentLine[j];
            }
            svgContent = string(
                abi.encodePacked(
                    svgContent,
                    '<tspan x="50%" dy="1.2em">',
                    string(line),
                    "</tspan>"
                )
            );
            currentLength = 0;
            lineNumber++;
        } else {
            currentLine[currentLength++] = strBytes[i];
        }
    }

    // Ajouter la dernière ligne
    if (currentLength > 0) {
        bytes memory line = new bytes(currentLength);
        for (uint256 j = 0; j < currentLength; j++) {
            line[j] = currentLine[j];
        }
        svgContent = string(
            abi.encodePacked(
                svgContent,
                '<tspan x="50%" dy="1.2em">',
                string(line),
                "</tspan>"
            )
        );
    }

    string memory svgEnd = "</text></svg>";

    return string(abi.encodePacked(svgStart, svgTextStart, svgContent, svgEnd));
}


function escapeJSONString(string memory input) internal pure returns (string memory) {
    bytes memory strBytes = bytes(input);
    bytes memory result = new bytes(strBytes.length * 2); // max si tout est \n
    uint256 j = 0;

    for (uint256 i = 0; i < strBytes.length; i++) {
        bytes1 char = strBytes[i];
        if (char == 0x5c) { result[j++] = 0x5c; result[j++] = 0x5c; } else if (char == "\n") {
            // ajoute deux caractères: '\' et 'n'
            result[j++] = "\\";
            result[j++] = "n";
        } else if (char == "\"") {
            // si jamais ton haiku contient des guillemets
            result[j++] = "\\";
            result[j++] = "\"";
        } else {
            result[j++] = char;
        }
    }

    bytes memory trimmedResult = new bytes(j);
    for (uint256 k = 0; k < j; k++) {
        trimmedResult[k] = result[k];
    }

    return string(trimmedResult);
}

function buyEdition(uint256 tokenId) external payable nonReentrant {
    require(_ownerOf(tokenId) != address(0), "Token does not exist");
    require(_IstokenForSale[tokenId], "Token is not for sale");

    uint256 price = _tokenPrices[tokenId];
    require(msg.value >= price, "Insufficient payment");

    address seller = ownerOf(tokenId);
    require(seller != msg.sender, "You already own this token");

    uint256 haikuId = _haikuIdFromToken(tokenId);
    Haiku storage h = haikus[haikuId];

    address artist = h.creator;
    require(artist != address(0), "Artist not set");

    bool isFirstSale = (seller == artist);

    /* =========================
       1️⃣ CALCUL DES MONTANTS
       ========================= */

    uint256 associationFee;
    uint256 sellerAmount;
    uint256 creatorBaseAmount;
    uint256[] memory extraAmounts = new uint256[](extraRecipients.length);
    uint256 totalExtraShare;

    if (isFirstSale) {
        associationFee = (price * 10) / 100;
        uint256 remaining = price - associationFee;

        for (uint256 i = 0; i < extraRecipients.length; i++) {
            if (extraPercents[i] > 0) {
                uint256 share = (remaining * extraPercents[i]) / 100;
                if (share > remaining / 2) share = remaining / 2;
                extraAmounts[i] = share;
                totalExtraShare += share;
            }
        }

        creatorBaseAmount = remaining - totalExtraShare;
        sellerAmount = 0;

    } else {
        sellerAmount = (price * 90) / 100;
        uint256 royaltyPool = price - sellerAmount;

        associationFee = (royaltyPool * 30) / 100;
        creatorBaseAmount = royaltyPool - associationFee;

        for (uint256 i = 0; i < extraRecipients.length; i++) {
            if (extraPercents[i] > 0) {
                uint256 share = (creatorBaseAmount * extraPercents[i]) / 100;
                extraAmounts[i] = share;
                totalExtraShare += share;
            }
        }

        creatorBaseAmount -= totalExtraShare;
    }

    /* =========================
       2️⃣ TRANSFERT ERC721 D’ABORD
       ========================= */

    _IstokenForSale[tokenId] = false;
    _transfer(seller, msg.sender, tokenId);

    /* =========================
       3️⃣ MISE À JOUR OWNERS
       ========================= */

    // retirer chez le vendeur
    for (uint256 i = 0; i < h.owners.length; i++) {
        if (h.owners[i].owner == seller) {
            uint256[] storage arr = h.owners[i].tokenIds;
            for (uint256 j = 0; j < arr.length; j++) {
                if (arr[j] == tokenId) {
                    arr[j] = arr[arr.length - 1];
                    arr.pop();
                    break;
                }
            }
            break;
        }
    }

    // ajouter chez l'acheteur
    bool found;
    for (uint256 i = 0; i < h.owners.length; i++) {
        if (h.owners[i].owner == msg.sender) {
            h.owners[i].tokenIds.push(tokenId);
            found = true;
            break;
        }
    }

// ✅ Code corrigé
if (!found) {
    uint256[] memory ids = new uint256[](1);
    ids[0] = tokenId;
    h.owners.push(OwnerInfo(msg.sender, ids));
}


    /* =========================
       4️⃣ HISTORIQUE
       ========================= */

    h.transactionHistory.push(Transaction({
        buyer: msg.sender,
        seller: seller,
        price: price,
        timestamp: block.timestamp
    }));

    h.editionsSold += 1;

    emit NFTSold(tokenId, msg.sender, price);

    /* =========================
       5️⃣ PAIEMENTS
       ========================= */

    if (associationFee > 0) {
        (bool a, ) = payable(associationAddress).call{value: associationFee}("");
        require(a, "Association payment failed");
    }

    for (uint256 i = 0; i < extraRecipients.length; i++) {
        if (extraAmounts[i] > 0) {
            (bool e, ) = payable(extraRecipients[i]).call{value: extraAmounts[i]}("");
            require(e, "Extra payment failed");
        }
    }

    if (creatorBaseAmount > 0) {
        (bool c, ) = payable(artist).call{value: creatorBaseAmount}("");
        require(c, "Artist payment failed");
    }

    if (sellerAmount > 0) {
        (bool s, ) = payable(seller).call{value: sellerAmount}("");
        require(s, "Seller payment failed");
    }


    // 7️⃣ REWARDS
    uint256 totalPoints = (price * 1000) / 1e18;
    uint256 assocPts = (totalPoints * associationFee) / price;
    RescollectionContract.addPendingPoints(associationAddress, assocPts);
    uint256 remainingPts = totalPoints - assocPts;

    for (uint256 i = 0; i < extraRecipients.length; i++) {
        if (extraAmounts[i] > 0) {
            uint256 pts = (totalPoints * extraAmounts[i]) / price;
            remainingPts -= pts;
            RescollectionContract.addPendingPoints(extraRecipients[i], pts);
        }
    }
    RescollectionContract.addPendingPoints(artist, remainingPts);

    emit RewardPointsCalculated(seller, totalPoints);

    // 8️⃣ REFUND
    if (msg.value > price) {
        (bool refund, ) = payable(msg.sender).call{value: msg.value - price}("");
        require(refund, "Refund failed");
    }

}


    function burnMultiple(uint256[] calldata tokenIds) external {
        for (uint256 i = 0; i < tokenIds.length; i++) {
            uint256 tokenId = tokenIds[i];
            require(ownerOf(tokenId) == msg.sender, "You do not own this NFT");
            require(!_IstokenForSale[tokenId], "Token is for sale and cannot be burned");

            // Appelle la fonction _burn pour brûler le token
            _burn(tokenId);

            // Mettre à jour l'état des haikus
            uint256 haikuId = _haikuIdFromToken(tokenId);
            haikus[haikuId].totalEditions -= 1;

            // Supprime le jeton de la collection
            uint256 index = findTokenIndex(tokenId);
            _tokensByCollection[collectionId][index] = _tokensByCollection[collectionId][_tokensByCollection[collectionId].length - 1];
            _tokensByCollection[collectionId].pop();

            emit NFTRemoved(tokenId);
        }
    }

    function listEditionForSale(uint256 tokenId, uint256 price) external {
        require(ownerOf(tokenId) == msg.sender, "Not your token");
        require(!_IstokenForSale[tokenId], "Already listed");
        require(price > 0, "Price must be > 0");

        _tokenPrices[tokenId] = price;
        _IstokenForSale[tokenId] = true;
        haikus[_haikuIdFromToken(tokenId)].priceHistory.push(price);

        emit NFTListedForSale(tokenId, price);
    }

    function removeEditionFromSale(uint256 tokenId) external {
        require(ownerOf(tokenId) == msg.sender, "Not your token");
        require(_IstokenForSale[tokenId], "Token not listed for sale");

        _IstokenForSale[tokenId] = false;
        _tokenPrices[tokenId] = 0; // optionnel, pour remettre le prix à zéro

        emit NFTRemoved(tokenId);
    }


    function getHaikuInfoUnique(uint256 haikuId) external view returns (uint256 firstTokenId, uint256 editionsCount) {
        firstTokenId = haikuIdToTokenId[haikuId];
        editionsCount = haikus[haikuId].totalEditions;
    }

    function getRemainingEditions(uint256 haikuId) external view returns (uint256) {
        uint256 total = haikus[haikuId].totalEditions;
        uint256 sold = haikus[haikuId].editionsSold;
        return total - sold;
    }

    function getTransactionHistory(uint256 tokenId) external view returns (Transaction[] memory) {
        return haikus[_haikuIdFromToken(tokenId)].transactionHistory;
    }

    function getTokenFullDetails(uint256 tokenId) external view returns (
        address owner,
        uint256 mintDate,
        uint256 currentPrice,
        bool forSale,
        uint256[] memory priceHistory,
        Transaction[] memory transactions,
        string memory haiku_,
        address creator_
    ) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");

        uint256 haikuId = _haikuIdFromToken(tokenId);
        Haiku storage haikuData = haikus[haikuId];

        owner = ownerOf(tokenId);
        mintDate = _mintDates[tokenId];
        currentPrice = _tokenPrices[tokenId];
        forSale = _IstokenForSale[tokenId];
        priceHistory = haikuData.priceHistory;
        transactions = haikuData.transactionHistory;
        haiku_ = haikuData.haiku;
        creator_ = haikuData.creator;
    }

    function getLastMintedTokenId() external view returns (uint256) {
        require(_tokenIdCounter.current() > 0, "No token minted yet");
        return _tokenIdCounter.current() - 1;
    }

    function getLastUniqueHaikusMinted() external view returns (uint256) {
        return _HaikusUnique.current();
    }

    function isNFTForSale(uint256 tokenId) external view returns (bool) {
        return _IstokenForSale[tokenId];
    }

    function _haikuIdFromToken(uint256 tokenId) internal view returns (uint256) {
        return tokenIdToHaikuId[tokenId];
    }


    function findTokenIndex(uint256 tokenId) internal view returns (uint256) {
        uint256[] storage tokens = _tokensByCollection[collectionId];
        for (uint256 i = 0; i < tokens.length; i++) {
            if (tokens[i] == tokenId) return i;
        }
        revert("Token not found in collection");
    }
}
