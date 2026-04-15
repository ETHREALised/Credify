export const analyzeNewsAPI = async (text) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const isFake = text.toLowerCase().includes("fake");

      resolve({
        status: isFake ? "Fake ❌" : "Real ✅",
        reason: isFake
          ? "No trusted sources found. Content appears misleading."
          : "Verified by multiple trusted news sources.",

        trustedMatches: isFake
          ? []
          : [
              {
                title: "BBC confirms this news",
                url: "https://bbc.com",
              },
              {
                title: "Reuters reports same story",
                url: "https://reuters.com",
              },
            ],

        otherMatches: [
          {
            title: "Some blog discussing this topic",
            url: "https://example.com",
          },
        ],
      });
    }, 1000);
  });
};