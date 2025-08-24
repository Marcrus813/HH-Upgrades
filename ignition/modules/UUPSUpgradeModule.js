const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

const boxUUPSModule = require("./UUPSModule");

/**
 * UUPS Upgrade Module
 * 
 * UUPS upgrade process:
 * 1. Deploy new implementation contract (BoxUUPSV2)
 * 2. Call upgradeToAndCall() on the proxy through the BoxUUPS interface
 * 3. The upgrade is authorized by _authorizeUpgrade() in the current implementation
 * 4. Optionally call initialization function on the new implementation
 * 
 * Key UUPS upgrade characteristics:
 * - Upgrade is initiated through the proxy using the current implementation's interface
 * - Current implementation's _authorizeUpgrade() must authorize the upgrade
 * - No separate admin contract needed
 * - Can call initialization functions atomically during upgrade
 */

const uupsUpgradeModule = buildModule("UUPSUpgradeModule", (m) => {
    const { boxProxy, deployer } = m.useModule(boxUUPSModule);
    
    // Deploy the new implementation (V2)
    const boxUUPSV2 = m.contract("BoxUUPSV2");
    
    // Option 1: Simple upgrade without initialization
    // m.call(boxProxy, "upgradeToAndCall", [boxUUPSV2, "0x"], {
    //     from: deployer,
    // });
    
    // Option 2: Upgrade with V2 initialization
    const initializeV2Calldata = m.encodeFunctionCall(boxUUPSV2, "initializeV2", []);
    
    m.call(boxProxy, "upgradeToAndCall", [boxUUPSV2, initializeV2Calldata], {
        from: deployer,
    });
    
    return { 
        boxUUPSV2,     // New implementation contract
        boxProxy,      // Proxy contract (still same address)
        deployer 
    };
});

const boxUUPSV2Module = buildModule("BoxUUPSV2Module", (m) => {
    const { boxUUPSV2, boxProxy, deployer } = m.useModule(uupsUpgradeModule);
    
    // Create a contract instance at the proxy address with BoxUUPSV2 ABI
    // Now the proxy has V2 functionality
    const boxV2Proxy = m.contractAt("BoxUUPSV2", boxProxy);
    
    return { 
        boxUUPSV2,     // Implementation contract
        boxProxy,      // Original proxy address
        boxV2Proxy,    // BoxUUPSV2 interface at proxy address
        deployer 
    };
});

module.exports = boxUUPSV2Module;