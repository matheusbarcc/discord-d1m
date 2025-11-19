import { REST, Routes } from 'discord.js';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Import commands
import * as registerCommand from './commands/register';
import * as d1mCommand from './commands/d1m';
import * as statusCommand from './commands/status';
import * as leaderboardCommand from './commands/leaderboard';
import * as announceWinnerCommand from './commands/announce-winner';
import * as historyCommand from './commands/history';

const commands = [
  registerCommand.data.toJSON(),
  d1mCommand.data.toJSON(),
  statusCommand.data.toJSON(),
  leaderboardCommand.data.toJSON(),
  announceWinnerCommand.data.toJSON(),
  historyCommand.data.toJSON(),
];

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;

if (!token || !clientId) {
  console.error('❌ Missing DISCORD_TOKEN or CLIENT_ID in environment variables');
  process.exit(1);
}

const rest = new REST().setToken(token);

(async () => {
  try {
    console.log(`🔄 Started refreshing ${commands.length} application (/) commands.`);

    let data;

    if (guildId) {
      // Deploy to specific guild (faster for testing)
      data = await rest.put(
        Routes.applicationGuildCommands(clientId, guildId),
        { body: commands },
      ) as any[];
      console.log(`✅ Successfully reloaded ${data.length} guild (/) commands.`);
    } else {
      // Deploy globally (takes up to 1 hour to propagate)
      data = await rest.put(
        Routes.applicationCommands(clientId),
        { body: commands },
      ) as any[];
      console.log(`✅ Successfully reloaded ${data.length} global (/) commands.`);
      console.log('⚠️  Global commands may take up to 1 hour to appear in all servers.');
    }

    console.log('\n📋 Deployed commands:');
    commands.forEach((cmd) => {
      console.log(`   /${cmd.name} - ${cmd.description}`);
    });

  } catch (error) {
    console.error('❌ Error deploying commands:', error);
  }
})();
