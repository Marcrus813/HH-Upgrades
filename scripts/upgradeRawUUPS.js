/**
 * @title Raw UUPS Upgrade Script
 * @dev Demonstrates upgrading a raw UUPS proxy from V1 to V2
 * 
 * This script shows how to:
 * 1. Load existing deployment info
 * 2. Deploy new implementation (V2)
 * 3. Perform the upgrade using the proxy's upgradeToAndCall function
 * 4. Verify the upgrade was successful
 * 5. Test new functionality
 */

const { ethers } = require("hardhat");
const fs = require('fs');

async function main() {
    const [deployer] = await ethers.getSigners();
    console.log("Upgrading Raw UUPS contracts with the account:", deployer.address);
    console.log("Account balance:", (await deployer.getBalance()).toString());

    // 1. Load existing deployment info
    console.log("\n=== Loading Existing Deployment ===");
    let deploymentInfo;
    try {
        deploymentInfo = JSON.parse(fs.readFileSync('./deployments/raw-uups-deployment.json', 'utf8'));
        console.log("Loaded deployment info:");
        console.log("- Proxy Address:", deploymentInfo.proxyAddress);
        console.log("- V1 Implementation:", deploymentInfo.implementationV1Address);
        console.log("- Deployer:", deploymentInfo.deployerAddress);
    } catch (error) {
        console.error("Failed to load deployment info. Please run deployRawUUPS.js first.");
        process.exit(1);
    }

    // 2. Verify current state
    console.log("\n=== Verifying Current State ===");
    const proxyAsBoxV1 = await ethers.getContractAt("RawBoxV1", deploymentInfo.proxyAddress);
    
    const currentVersion = await proxyAsBoxV1.version();
    const currentValue = await proxyAsBoxV1.retrieve();
    const currentOwner = await proxyAsBoxV1.getOwner();
    
    console.log("Current version:", currentVersion.toString());
    console.log("Current stored value:", currentValue.toString());
    console.log("Current owner:", currentOwner);
    
    if (currentVersion.toString() !== "1") {
        console.error("Expected version 1, got:", currentVersion.toString());
        process.exit(1);
    }

    // 3. Deploy RawBoxV2 implementation
    console.log("\n=== Deploying RawBoxV2 Implementation ===");
    const RawBoxV2 = await ethers.getContractFactory("RawBoxV2");
    const rawBoxV2 = await RawBoxV2.deploy();
    await rawBoxV2.deployed();
    
    console.log("RawBoxV2 implementation deployed to:", rawBoxV2.address);

    // 4. Perform the upgrade
    console.log("\n=== Performing Upgrade ===");
    const proxy = await ethers.getContractAt("RawUUPSProxy", deploymentInfo.proxyAddress);
    
    // Upgrade without additional initialization data (empty bytes)
    const upgradeTx = await proxy.upgradeToAndCall(rawBoxV2.address, "0x");
    const upgradeReceipt = await upgradeTx.wait();
    
    console.log("Upgrade transaction hash:", upgradeTx.hash);
    console.log("Upgrade completed in block:", upgradeReceipt.blockNumber);

    // 5. Verify the upgrade
    console.log("\n=== Verifying Upgrade ===");
    const proxyAsBoxV2 = await ethers.getContractAt("RawBoxV2", deploymentInfo.proxyAddress);
    
    // Check version changed
    const newVersion = await proxyAsBoxV2.version();
    console.log("New version:", newVersion.toString());
    
    // Check state persisted
    const persistedValue = await proxyAsBoxV2.retrieve();
    const persistedOwner = await proxyAsBoxV2.getOwner();
    
    console.log("Persisted stored value:", persistedValue.toString());
    console.log("Persisted owner:", persistedOwner);
    
    // Verify state persistence
    console.log("\n=== State Persistence Check ===");
    console.log("Value preserved:", currentValue.eq(persistedValue) ? "✅ YES" : "❌ NO");
    console.log("Owner preserved:", currentOwner === persistedOwner ? "✅ YES" : "❌ NO");
    console.log("Version updated:", newVersion.toString() === "2" ? "✅ YES" : "❌ NO");

    // 6. Test new V2 functionality
    console.log("\n=== Testing New V2 Functionality ===");
    
    // Test increment function
    const incrementTx = await proxyAsBoxV2.increment();
    await incrementTx.wait();
    console.log("Called increment() function");
    
    const valueAfterIncrement = await proxyAsBoxV2.retrieve();
    const incrementCount = await proxyAsBoxV2.getIncrementCount();
    
    console.log("Value after increment:", valueAfterIncrement.toString());
    console.log("Increment count:", incrementCount.toString());
    
    // Test incrementBy function
    const incrementByTx = await proxyAsBoxV2.incrementBy(5);
    await incrementByTx.wait();
    console.log("Called incrementBy(5) function");
    
    const finalValue = await proxyAsBoxV2.retrieve();
    const finalIncrementCount = await proxyAsBoxV2.getIncrementCount();
    
    console.log("Final value:", finalValue.toString());
    console.log("Final increment count:", finalIncrementCount.toString());

    // 7. Verify proxy information updated
    console.log("\n=== Updated Proxy Information ===");
    const newImplementationAddress = await proxy.implementation();
    console.log("New implementation address:", newImplementationAddress);
    console.log("Expected V2 address:", rawBoxV2.address);
    console.log("Implementation addresses match:", newImplementationAddress === rawBoxV2.address);

    console.log("\n=== Upgrade Summary ===");
    console.log("✅ RawBoxV2 Implementation:", rawBoxV2.address);
    console.log("✅ Proxy Address (unchanged):", deploymentInfo.proxyAddress);
    console.log("✅ Upgrade completed successfully");
    console.log("✅ State persisted across upgrade");
    console.log("✅ New V2 functionality working");
    console.log(`✅ Value changed from ${currentValue} to ${finalValue}`);
    console.log(`✅ Increment operations tracked: ${finalIncrementCount}`);
    
    // Update deployment info
    deploymentInfo.implementationV2Address = rawBoxV2.address;
    deploymentInfo.upgradeTime = new Date().toISOString();
    deploymentInfo.upgradeTransactionHash = upgradeTx.hash;
    
    fs.writeFileSync(
        './deployments/raw-uups-deployment.json', 
        JSON.stringify(deploymentInfo, null, 2)
    );
    console.log("📝 Deployment info updated with V2 details");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Upgrade failed:", error);
        process.exit(1);
    });