import { Client, Collection, GatewayIntentBits, Events, EmbedBuilder } from 'discord.js';
import * as cron from 'node-cron';
import * as dotenv from 'dotenv';
import GameDatabase from './database';
import { getCurrentWeekId, formatDate } from './utils';

// Load environment variables
dotenv.config();

// Import commands
import * as registerCommand from './commands/register';
import * as d1mCommand from './commands/d1m';
import * as statusCommand from './commands/status';
import * as leaderboardCommand from './commands/leaderboard';
import * as announceWinnerCommand from './commands/announce-winner';
import * as historyCommand from './commands/history';

// Extend Client type to include commands
interface BotClient extends Client {
  commands: Collection<string, any>;
  db: GameDatabase;
}

// Create client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
  ],
}) as BotClient;

// Initialize database
client.db = new GameDatabase();

// Initialize commands collection
client.commands = new Collection();

// Add commands
client.commands.set(registerCommand.data.name, registerCommand);
client.commands.set(d1mCommand.data.name, d1mCommand);
client.commands.set(statusCommand.data.name, statusCommand);
client.commands.set(leaderboardCommand.data.name, leaderboardCommand);
client.commands.set(announceWinnerCommand.data.name, announceWinnerCommand);
client.commands.set(historyCommand.data.name, historyCommand);

// Bot ready event
client.once(Events.ClientReady, (readyClient) => {
  console.log(`✅ Bot is ready! Logged in as ${readyClient.user.tag}`);
  console.log(`📊 Total registered players: ${client.db.getPlayerCount()}`);
  console.log(`🎮 Game active: ${client.db.isGameActive() ? 'Yes' : 'No'}`);

  const gameState = client.db.getGameState();
  if (!gameState.isGameActive) {
    console.log(`🏆 Eternal Champion: ${gameState.eternalChampionUsername} (${gameState.championRollValue})`);
  }

  setupScheduler();
});

// Handle interactions
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = client.commands.get(interaction.commandName);

  if (!command) {
    console.error(`No command matching ${interaction.commandName} was found.`);
    return;
  }

  try {
    await command.execute(interaction, client.db);
  } catch (error) {
    console.error('Error executing command:', error);
    const reply = {
      content: '❌ There was an error executing this command!',
      ephemeral: true,
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(reply);
    } else {
      await interaction.reply(reply);
    }
  }
});

// Setup weekly game scheduler
function setupScheduler() {
  // Get configuration from environment
  const gameDay = parseInt(process.env.GAME_DAY || '0'); // 0 = Sunday
  const gameHour = parseInt(process.env.GAME_HOUR || '17');
  const gameMinute = parseInt(process.env.GAME_MINUTE || '0');

  // Create cron expression for Sunday at 17:00
  // Format: minute hour day-of-month month day-of-week
  // Day of week: 0 = Sunday
  const cronExpression = `${gameMinute} ${gameHour} * * ${gameDay}`;

  console.log(`⏰ Scheduler set up for: ${cronExpression} (Sunday ${gameHour}:${String(gameMinute).padStart(2, '0')} GMT-3)`);

  cron.schedule(cronExpression, async () => {
    console.log('🎮 Weekly game time triggered!');
    await announceNewWeek();
  }, {
    timezone: process.env.GAME_TIMEZONE || 'America/Sao_Paulo'
  });

  // Also check every hour if we should announce results from previous week
  cron.schedule('0 * * * *', async () => {
    await checkAndAnnounceResults();
  }, {
    timezone: process.env.GAME_TIMEZONE || 'America/Sao_Paulo'
  });
}

// Announce new week start
async function announceNewWeek() {
  if (!client.db.isGameActive()) {
    console.log('Game is not active, skipping new week announcement');
    return;
  }

  const channelId = process.env.ANNOUNCEMENT_CHANNEL_ID;
  if (!channelId) {
    console.error('ANNOUNCEMENT_CHANNEL_ID not set in environment');
    return;
  }

  const channel = await client.channels.fetch(channelId);
  if (!channel || !channel.isTextBased() || !('send' in channel)) {
    console.error('Invalid announcement channel');
    return;
  }

  const weekId = getCurrentWeekId();
  const totalPlayers = client.db.getPlayerCount();

  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('🎮 D 1 Milhão - New Week!')
    .setDescription(`Week ${weekId} has started!`)
    .addFields(
      { name: '🎲 How to Play', value: 'Use `/d1m` to roll your number (0 - 1,000,000)', inline: false },
      { name: '🏆 Goal', value: 'Get the highest number to win this week!', inline: false },
      { name: '👑 Special', value: 'Roll exactly **1,000,000** to become the eternal champion!', inline: false },
      { name: '👥 Players', value: `${totalPlayers} registered`, inline: true },
      { name: '⏰ Deadline', value: 'Before next Sunday', inline: true }
    )
    .setTimestamp()
    .setFooter({ text: 'Good luck everyone!' });

  await channel.send({ content: '@everyone', embeds: [embed] });
  console.log(`✅ New week announcement sent for week ${weekId}`);
}

// Check and announce results if all players rolled
async function checkAndAnnounceResults() {
  if (!client.db.isGameActive()) {
    return;
  }

  const weekId = getCurrentWeekId();
  const totalPlayers = client.db.getPlayerCount();
  const rollsThisWeek = client.db.getRollCountForWeek(weekId);

  // Check if all players have rolled
  if (rollsThisWeek === totalPlayers && totalPlayers > 0) {
    // Check if winner already announced
    const existingWinner = client.db.getWeeklyWinner(weekId);
    if (existingWinner) {
      return; // Already announced
    }

    console.log('All players have rolled, announcing results...');

    const channelId = process.env.ANNOUNCEMENT_CHANNEL_ID;
    if (!channelId) return;

    const channel = await client.channels.fetch(channelId);
    if (!channel || !channel.isTextBased() || !('send' in channel)) return;

    const rolls = client.db.getRollsForWeek(weekId);
    const winningRoll = rolls[0];
    const winner = await client.users.fetch(winningRoll.userId);

    // Save weekly winner
    client.db.addWeeklyWinner(weekId, winningRoll.userId, winner.username, winningRoll.value);

    const embed = new EmbedBuilder()
      .setColor(0xFFD700)
      .setTitle(`🏆 Week ${weekId} Winner!`)
      .setDescription('All players have rolled! Here are the results:')
      .addFields(
        { name: '👑 Winner', value: winner.username, inline: true },
        { name: '🎲 Winning Roll', value: winningRoll.value.toLocaleString(), inline: true }
      )
      .setTimestamp()
      .setFooter({ text: 'Congratulations!' });

    if (winner.avatarURL()) {
      embed.setThumbnail(winner.avatarURL()!);
    }

    // Show top 3
    if (rolls.length >= 3) {
      const top3Text = rolls.slice(0, 3).map((roll, idx) => {
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
        return `${medal} **${roll.userId}**: ${roll.value.toLocaleString()}`;
      }).join('\n');

      embed.addFields({ name: '🏅 Top 3', value: top3Text, inline: false });
    }

    await channel.send({ content: `<@${winningRoll.userId}>`, embeds: [embed] });
    console.log(`✅ Winner announced for week ${weekId}`);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n⏳ Shutting down...');
  client.db.close();
  client.destroy();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n⏳ Shutting down...');
  client.db.close();
  client.destroy();
  process.exit(0);
});

// Initialize and start the bot
async function start() {
  // Initialize database
  console.log('🔄 Initializing database...');
  await client.db.init();
  console.log('✅ Database initialized');

  // Login to Discord
  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    console.error('❌ DISCORD_TOKEN is not set in environment variables');
    process.exit(1);
  }

  await client.login(token);
}

start().catch((error) => {
  console.error('❌ Failed to start bot:', error);
  process.exit(1);
});
