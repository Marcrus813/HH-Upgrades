// SPDX-License-Identifier: MIT
pragma solidity ^0.8.7;

/**
 * @title RawUUPSProxy
 * @dev Raw implementation of UUPS (Universal Upgradeable Proxy Standard) proxy
 * 
 * This is a minimal implementation that demonstrates the core concepts of UUPS:
 * 1. ERC1967 storage slots for implementation address
 * 2. Delegatecall mechanism to forward calls to implementation
 * 3. Upgrade functionality that calls the implementation's upgrade authorization
 * 
 * Key differences from Transparent Proxy:
 * - No admin/user function separation needed
 * - Upgrade logic lives in implementation contract
 * - Single proxy contract type handles all functions
 * - More gas efficient (no admin checks on every call)
 */
contract RawUUPSProxy {
    /**
     * @dev Storage slot with the address of the current implementation.
     * This is the keccak-256 hash of "eip1967.proxy.implementation" subtracted by 1.
     */
    bytes32 private constant IMPLEMENTATION_SLOT = 
        0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc;
    
    /**
     * @dev Storage slot for the admin address (used only for initial setup)
     * This is the keccak-256 hash of "eip1967.proxy.admin" subtracted by 1.
     */
    bytes32 private constant ADMIN_SLOT = 
        0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103;

    /**
     * @dev Emitted when the implementation is upgraded.
     */
    event Upgraded(address indexed implementation);

    /**
     * @dev Emitted when the admin account has changed.
     */
    event AdminChanged(address previousAdmin, address newAdmin);

    /**
     * @dev Contract constructor
     * @param implementation Address of the initial implementation contract
     * @param data Optional data to send to the implementation's initializer
     */
    constructor(address implementation, bytes memory data) {
        _setImplementation(implementation);
        _setAdmin(msg.sender);
        
        if (data.length > 0) {
            (bool success, ) = implementation.delegatecall(data);
            require(success, "RawUUPSProxy: initialization failed");
        }
    }

    /**
     * @dev Fallback function that delegates calls to the current implementation.
     * Will run if no other function in the contract matches the call data.
     */
    fallback() external payable {
        _delegate(_getImplementation());
    }

    /**
     * @dev Fallback function that delegates calls to the current implementation.
     * Will run if call data is empty.
     */
    receive() external payable {
        _delegate(_getImplementation());
    }

    /**
     * @dev Upgrade the implementation of the proxy.
     * This function is called directly on the proxy and delegates the authorization
     * check to the current implementation contract.
     */
    function upgradeToAndCall(address newImplementation, bytes memory data) 
        external 
        payable 
    {
        address currentImplementation = _getImplementation();
        
        // Call the current implementation's _authorizeUpgrade function
        // This is the key UUPS mechanism - the implementation controls upgrade authorization
        (bool success, ) = currentImplementation.delegatecall(
            abi.encodeWithSignature("_authorizeUpgrade(address)", newImplementation)
        );
        require(success, "RawUUPSProxy: upgrade authorization failed");
        
        // Set the new implementation
        _setImplementation(newImplementation);
        emit Upgraded(newImplementation);
        
        // Call the new implementation with initialization data if provided
        if (data.length > 0) {
            (bool initSuccess, ) = newImplementation.delegatecall(data);
            require(initSuccess, "RawUUPSProxy: upgrade initialization failed");
        }
    }

    /**
     * @dev Returns the current implementation address.
     */
    function implementation() external view returns (address) {
        return _getImplementation();
    }

    /**
     * @dev Returns the current admin address.
     */
    function admin() external view returns (address) {
        return _getAdmin();
    }

    /**
     * @dev Internal function to get the implementation address from storage.
     */
    function _getImplementation() internal view returns (address impl) {
        bytes32 slot = IMPLEMENTATION_SLOT;
        assembly {
            impl := sload(slot)
        }
    }

    /**
     * @dev Internal function to set the implementation address in storage.
     */
    function _setImplementation(address implementation) internal {
        require(implementation.code.length > 0, "RawUUPSProxy: implementation is not a contract");
        
        bytes32 slot = IMPLEMENTATION_SLOT;
        assembly {
            sstore(slot, implementation)
        }
    }

    /**
     * @dev Internal function to get the admin address from storage.
     */
    function _getAdmin() internal view returns (address adm) {
        bytes32 slot = ADMIN_SLOT;
        assembly {
            adm := sload(slot)
        }
    }

    /**
     * @dev Internal function to set the admin address in storage.
     */
    function _setAdmin(address newAdmin) internal {
        bytes32 slot = ADMIN_SLOT;
        assembly {
            sstore(slot, newAdmin)
        }
        emit AdminChanged(_getAdmin(), newAdmin);
    }

    /**
     * @dev Internal function to delegate calls to the implementation.
     * This is the core proxy mechanism.
     */
    function _delegate(address implementation) internal {
        assembly {
            // Copy msg.data to memory
            calldatacopy(0, 0, calldatasize())

            // Call the implementation contract
            let result := delegatecall(gas(), implementation, 0, calldatasize(), 0, 0)

            // Copy the returned data to memory
            returndatacopy(0, 0, returndatasize())

            switch result
            case 0 {
                // delegatecall failed, revert with returned data
                revert(0, returndatasize())
            }
            default {
                // delegatecall succeeded, return the data
                return(0, returndatasize())
            }
        }
    }
}