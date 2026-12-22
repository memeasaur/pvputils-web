// Publishes the latest mod changelog to the Modrinth project page.
// Run manually on release: npm run modrinth:sync (needs MODRINTH_API_TOKEN)
import { MOD_DATA } from "../data.ts";

const token = process.env.MODRINTH_API_TOKEN;
if (!token)
    throw new Error("MODRINTH_API_TOKEN is not set");

const response = await fetch("https://api.modrinth.com/v2/project/fabric-pvp-utils", {
    method: "PATCH",
    headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
    },
    body: JSON.stringify({ body: MOD_DATA[0].markdown }),
});
if (!response.ok)
    throw new Error(`Modrinth returned ${response.status}: ${await response.text()}`);
console.log("Modrinth description updated");
