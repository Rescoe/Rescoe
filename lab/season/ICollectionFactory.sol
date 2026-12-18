// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

interface ICollectionFactory {
    function createDynamicCollection(
        string calldata name,
        string calldata collectionType,
        address user,
        uint256 collectionId
    ) external returns (address);

    function registerCollection(address collection) external;

    // ✅ AJOUTS pour le système pending points
    function addPendingPoints(address user, uint256 points) external;
    function getPendingPoints(address user) external view returns (uint256);
    function claimAllPendingPoints() external;


}

interface IPublicationGate { function canPublish(address user,uint256 id) external view returns(bool); }
