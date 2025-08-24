// SPDX-License-Identifier: MIT
pragma solidity ^0.8.7;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {ERC1967Utils} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Utils.sol";

/**
 * @title BoxUUPS
 * @dev UUPS (Universal Upgradeable Proxy Standard) implementation of Box contract
 * 
 * Key UUPS characteristics:
 * - Upgrade logic is in the implementation contract
 * - Uses ERC1967Proxy as the proxy contract
 * - More gas efficient than Transparent Proxy
 * - Single proxy contract type
 * - Implementation controls upgrade authorization
 */
contract BoxUUPS is Initializable, OwnableUpgradeable, UUPSUpgradeable {
    uint256 internal s_value;

    event ValueChanged(uint256 indexed oldValue, uint256 indexed newValue);

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /**
     * @dev Initialize the contract
     * @param initialOwner The initial owner of the contract
     */
    function initialize(address initialOwner) public initializer {
        __Ownable_init(initialOwner);
        __UUPSUpgradeable_init();
    }

    /**
     * @dev Authorize upgrade - only owner can upgrade
     * This function is called by the proxy before executing an upgrade
     */
    function _authorizeUpgrade(address newImplementation)
        internal
        override
        onlyOwner
    {
        // Additional upgrade validation logic can be added here
        // For example: version compatibility checks, feature flags, etc.
    }

    /**
     * @dev Store a value
     * @param value The value to store
     */
    function store(uint256 value) public {
        uint256 oldValue = s_value;
        s_value = value;
        emit ValueChanged(oldValue, value);
    }

    /**
     * @dev Retrieve the stored value
     * @return The stored value
     */
    function retrieve() public view returns (uint256) {
        return s_value;
    }

    /**
     * @dev Get contract version
     * @return Version number
     */
    function version() public pure returns (uint256) {
        return 1;
    }

    /**
     * @dev Get implementation address (useful for debugging)
     * @return Implementation address
     */
    function getImplementation() public view returns (address) {
        return ERC1967Utils.getImplementation();
    }
}