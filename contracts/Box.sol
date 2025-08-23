// Implementation
// SPDX-License-Identifier: SEE LICENSE IN LICENSE
pragma solidity ^0.8.7;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";

contract Box is Initializable, OwnableUpgradeable, UUPSUpgradeable {
    uint256 internal s_value;

    event ValueChanged(uint256 indexed oldValue, uint256 indexed newValue);

    // Constructor should call `_disableInitializers` 
    constructor() {
        _disableInitializers(); // Locks the contract to disable any future initializations, prevent data loss
    }

    function initialize(address initialOwner) public initializer {
        __Ownable_init(initialOwner); // Sets initial owner to `initialOwner`
        __UUPSUpgradeable_init(); 
    }

    function _authorizeUpgrade(address newImplementation)
        internal
        override
        onlyOwner
    {}

    function store(uint256 value) public {
        uint256 oldValue = s_value;
        s_value = value;
        emit ValueChanged(oldValue, value);
    }

    function retrieve() public view returns (uint256 result) {
        result = s_value;
    }

    function version() public pure returns (uint256 ver) {
        ver = 1;
    }
}
