// check_models.js
// require('dotenv').config();

const apiKey = "AIzaSyC3uBYdgthKysRwIXvQqwICiEnaJRBll0U";
const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`;

async function listAvailableModels() {
  console.log("Checking available models for your API key...");
  
  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.error) {
      console.error("API Error:", data.error.message);
    } else if (data.models) {
      console.log("\nSUCCESS! You have access to these models:");
      // Filter for 'generateContent' capable models
      const chatModels = data.models.filter(m => m.supportedGenerationMethods.includes("generateContent"));
      
      chatModels.forEach(model => {
        console.log(`- ${model.name.replace("models/", "")}`); // We remove 'models/' for easier reading
      });
      
      console.log("\nRECOMMENDATION: Copy one of the names above exactly into your server.js file.");
    } else {
      console.log("No models found. Check your API key.");
    }
  } catch (err) {
    console.error("Network Error:", err);
  }
}

listAvailableModels();