import hre from "hardhat";
const { ethers } = hre;

async function main() {
  console.log("Starting MyToken deployment...");

  // Get the deployer account
  const signers = await ethers.getSigners();
  if (signers.length === 0) {
    throw new Error("No signers available. Please check your network configuration and private key in .env file.");
  }
  
  const [deployer] = signers;
  if (!deployer) {
    throw new Error("No deployer account found. Please check your private key configuration.");
  }
  
  console.log("Deploying contracts with the account:", deployer.address);

  // Get account balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  // Get the contract factory
  const MyToken = await ethers.getContractFactory("MyToken");
  
  // Deploy the contract with the deployer as the initial owner
  console.log("Deploying MyToken contract...");
  const myToken = await MyToken.deploy(deployer.address);
  
  // Wait for deployment to complete
  await myToken.waitForDeployment();
  
  const contractAddress = await myToken.getAddress();
  console.log("MyToken deployed to:", contractAddress);

  // Verify contract details
  console.log("\n=== Contract Details ===");
  console.log("Name:", await myToken.name());
  console.log("Symbol:", await myToken.symbol());
  console.log("Decimals:", await myToken.decimals());
  console.log("Max Supply:", ethers.formatEther(await myToken.cap()), "MTK");
  console.log("Current Supply:", ethers.formatEther(await myToken.totalSupply()), "MTK");
  console.log("Owner:", await myToken.owner());

  // Save deployment info
  const network = await ethers.provider.getNetwork();
  const deploymentInfo = {
    contractAddress: contractAddress,
    deployer: deployer.address,
    network: network.name,
    chainId: network.chainId.toString(),
    blockNumber: await ethers.provider.getBlockNumber(),
    timestamp: new Date().toISOString(),
    contractDetails: {
      name: await myToken.name(),
      symbol: await myToken.symbol(),
      decimals: (await myToken.decimals()).toString(),
      maxSupply: (await myToken.cap()).toString(),
      owner: await myToken.owner()
    }
  };

  console.log("\n=== Deployment Summary ===");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  // Instructions for verification
  console.log("\n=== Next Steps ===");
  console.log("1. Verify the contract on Etherscan:");
  console.log(`   npx hardhat verify --network sepolia ${contractAddress} "${deployer.address}"`);
  console.log("\n2. Interact with the contract:");
  console.log(`   Contract Address: ${contractAddress}`);
  console.log(`   Owner Address: ${deployer.address}`);
  console.log("\n3. Example interactions:");
  console.log("   - Mint tokens: myToken.mint(address, amount)");
  console.log("   - Check balance: myToken.balanceOf(address)");
  console.log("   - Burn tokens: myToken.burn(amount)");

  return contractAddress;
}

// Execute the deployment
main()
  .then((contractAddress) => {
    console.log(`\nDeployment completed successfully!`);
    console.log(`Contract Address: ${contractAddress}`);
    process.exit(0);
  })
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  });