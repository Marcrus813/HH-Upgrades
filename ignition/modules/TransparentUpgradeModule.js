const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");

const boxTransparentModule = require("./TransparentModule");

/**
 * Transparent Proxy Upgrade Module
 * 
 * Transparent Proxy upgrade process:
 * 1. Deploy new implementation contract (BoxTransparentV2)
 * 2. Call upgradeAndCall() on the ProxyAdmin contract
 * 3. ProxyAdmin updates the implementation address in the proxy
 * 4. Optionally call initialization function on the new implementation
 * 
 * Key Transparent Proxy upgrade characteristics:
 * - Upgrade is initiated through the ProxyAdmin contract
 * - Only ProxyAdmin owner can perform upgrades
 * - ProxyAdmin handles all administrative functions
 * - Can call initialization functions atomically during upgrade
 */

const transparentUpgradeModule = buildModule("TransparentUpgradeModule", (m) => {
    const { proxy, proxyAdmin, deployer } = m.useModule(boxTransparentModule);
    
    // Deploy the new implementation (V2)
    const boxTransparentV2 = m.contract("BoxTransparentV2");
    
    // Option 1: Simple upgrade without initialization
    // m.call(proxyAdmin, "upgrade", [proxy, boxTransparentV2], {
    //     from: deployer,
    // });
    
    // Option 2: Upgrade with V2 initialization
    const initializeV2Calldata = m.encodeFunctionCall(boxTransparentV2, "initializeV2", []);
    
    m.call(proxyAdmin, "upgradeAndCall", [proxy, boxTransparentV2, initializeV2Calldata], {
        from: deployer,
    });
    
    return { 
        boxTransparentV2,  // New implementation contract
        proxy,             // Proxy contract (still same address)
        proxyAdmin,        // ProxyAdmin contract
        deployer 
    };
});

const boxTransparentV2Module = buildModule("BoxTransparentV2Module", (m) => {
    const { boxTransparentV2, proxy, proxyAdmin, deployer } = m.useModule(transparentUpgradeModule);
    
    // Create a contract instance at the proxy address with BoxTransparentV2 ABI
    // Now the proxy has V2 functionality
    const boxV2Proxy = m.contractAt("BoxTransparentV2", proxy);
    
    return { 
        boxTransparentV2,  // Implementation contract
        proxy,             // Original proxy address
        proxyAdmin,        // ProxyAdmin contract
        boxV2Proxy,        // BoxTransparentV2 interface at proxy address
        deployer 
    };
});

module.exports = boxTransparentV2Module;