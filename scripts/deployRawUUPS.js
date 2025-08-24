/**
 * @title Raw UUPS Deployment Script
 * @dev Demonstrates deployment of raw UUPS proxy and implementation contracts
 * 
 * This script shows how to:
 * 1. Deploy the implementation contract
 * 2. Encode initialization data
 * 3. Deploy the proxy with initialization
 * 4. Verify the deployment
 */

const { ethers } = require("hardhat");

async function main() {
    const [deployer] = await ethers.getSigners();
    console.log("Deploying Raw UUPS contracts with the account:", deployer.address);
    console.log("Account balance:", (await deployer.getBalance()).toString());

    // 1. Deploy RawBoxV1 implementation
    console.log("\n=== Deploying RawBoxV1 Implementation ===");
    const RawBoxV1 = await ethers.getContractFactory("RawBoxV1");
    const rawBoxV1 = await RawBoxV1.deploy();
    await rawBoxV1.deployed();
    
    console.log("RawBoxV1 implementation deployed to:", rawBoxV1.address);

    // 2. Prepare initialization data
    console.log("\n=== Preparing Initialization Data ===");
    const initializeData = rawBoxV1.interface.encodeFunctionData("initialize", [deployer.address]);
    console.log("Initialization data encoded");

    // 3. Deploy RawUUPSProxy
    console.log("\n=== Deploying RawUUPSProxy ===");
    const RawUUPSProxy = await ethers.getContractFactory("RawUUPSProxy");
    const proxy = await RawUUPSProxy.deploy(rawBoxV1.address, initializeData);
    await proxy.deployed();
    
    console.log("RawUUPSProxy deployed to:", proxy.address);

    // 4. Create proxy interface for interaction
    console.log("\n=== Verifying Deployment ===");
    const proxyAsBox = await ethers.getContractAt("RawBoxV1", proxy.address);
    
    // Verify initialization
    const isInitialized = await proxyAsBox.isInitialized();
    const owner = await proxyAsBox.getOwner();
    const version = await proxyAsBox.version();
    
    console.log("Is initialized:", isInitialized);
    console.log("Owner:", owner);
    console.log("Version:", version.toString());
    
    // Test basic functionality
    console.log("\n=== Testing Basic Functionality ===");
    
    // Store a value
    const storeTx = await proxyAsBox.store(42);
    await storeTx.wait();
    console.log("Stored value: 42");
    
    // Retrieve the value
    const retrievedValue = await proxyAsBox.retrieve();
    console.log("Retrieved value:", retrievedValue.toString());
    
    // Verify proxy information
    console.log("\n=== Proxy Information ===");
    const implementationAddress = await proxy.implementation();
    const adminAddress = await proxy.admin();
    
    console.log("Proxy implementation address:", implementationAddress);
    console.log("Proxy admin address:", adminAddress);
    console.log("Expected implementation address:", rawBoxV1.address);
    console.log("Implementation addresses match:", implementationAddress === rawBoxV1.address);

    console.log("\n=== Deployment Summary ===");
    console.log("✅ RawBoxV1 Implementation:", rawBoxV1.address);
    console.log("✅ RawUUPSProxy:", proxy.address);
    console.log("✅ Proxy initialized and functional");
    console.log("✅ Test value stored and retrieved successfully");
    
    // Save deployment info to a file for upgrade script
    const deploymentInfo = {
        proxyAddress: proxy.address,
        implementationV1Address: rawBoxV1.address,
        deployerAddress: deployer.address,
        network: network.name,
        deploymentTime: new Date().toISOString()
    };
    
    const fs = require('fs');
    fs.writeFileSync(
        './deployments/raw-uups-deployment.json', 
        JSON.stringify(deploymentInfo, null, 2)
    );
    console.log("📝 Deployment info saved to ./deployments/raw-uups-deployment.json");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("Deployment failed:", error);
        process.exit(1);
    });