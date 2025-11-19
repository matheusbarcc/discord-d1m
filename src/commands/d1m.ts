import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import GameDatabase from '../database';
import { getCurrentWeekId, generateRoll, formatDate } from '../utils';

export const data = new SlashCommandBuilder()
  .setName('d1m')
  .setDescription('Roll your number for this week (0 - 1,000,000)');

export async function execute(interaction: ChatInputCommandInteraction, db: GameDatabase) {
  const userId = interaction.user.id;
  const username = interaction.user.username;
  const weekId = getCurrentWeekId();

  // Check if game is still active
  if (!db.isGameActive()) {
    const gameState = db.getGameState();
    return interaction.reply({
      content: `🏆 The game has ended!\n\n**${gameState.eternalChampionUsername}** rolled **1,000,000** and became the eternal champion on ${formatDate(gameState.championDate!)}.`,
      ephemeral: true
    });
  }

  // Check if player is registered
  if (!db.isPlayerRegistered(userId)) {
    return interaction.reply({
      content: '❌ You must register first! Use `/register` to join the game.',
      ephemeral: true
    });
  }

  // Check if player already rolled this week
  if (db.hasPlayerRolledThisWeek(userId, weekId)) {
    const existingRoll = db.getPlayerRollForWeek(userId, weekId);
    return interaction.reply({
      content: `⚠️ You already rolled this week!\n\nYour roll: **${existingRoll!.value.toLocaleString()}**\n\nWait until next Sunday at 17:00 GMT-3 for the new week.`,
      ephemeral: true
    });
  }

  // Generate the roll
  const rollValue = generateRoll();

  // Save the roll
  db.addRoll(userId, weekId, rollValue);

  // Check if this is the eternal champion roll
  if (rollValue === 1000000) {
    db.setEternalChampion(userId, username, rollValue);

    const embed = new EmbedBuilder()
      .setColor(0xFFD700) // Gold color
      .setTitle('🎊 ETERNAL CHAMPION! 🎊')
      .setDescription(`**${username}** has rolled **1,000,000**!`)
      .addFields(
        { name: '👑 Eternal Champion', value: username, inline: true },
        { name: '🎲 Roll', value: '1,000,000', inline: true },
        { name: '📅 Date', value: formatDate(Date.now()), inline: false }
      )
      .setTimestamp()
      .setFooter({ text: 'D 1 Milhão - Game Over' });

    // Reply publicly to announce the eternal champion
    await interaction.reply({
      content: '@everyone',
      embeds: [embed]
    });

    return;
  }

  // Regular roll
  const embed = new EmbedBuilder()
    .setColor(rollValue >= 900000 ? 0x00FF00 : rollValue >= 500000 ? 0xFFFF00 : 0xFF6B6B)
    .setTitle('🎲 D 1 Milhão - Roll')
    .setDescription(`**${username}** rolled their number for week ${weekId}`)
    .addFields(
      { name: '🎯 Your Roll', value: `**${rollValue.toLocaleString()}**`, inline: true },
      { name: '📊 Week', value: weekId, inline: true }
    )
    .setTimestamp()
    .setFooter({ text: 'Good luck!' });

  // Show additional message if it's a really high roll
  let additionalMessage = '';
  if (rollValue >= 999000) {
    additionalMessage = '\n\n🔥 **SO CLOSE TO 1,000,000!**';
  } else if (rollValue >= 950000) {
    additionalMessage = '\n\n⭐ **Excellent roll!**';
  } else if (rollValue >= 900000) {
    additionalMessage = '\n\n✨ **Great roll!**';
  }

  await interaction.reply({
    content: additionalMessage || undefined,
    embeds: [embed],
    ephemeral: false
  });

  // Check if all players have rolled
  const totalPlayers = db.getPlayerCount();
  const rollsThisWeek = db.getRollCountForWeek(weekId);

  if (rollsThisWeek === totalPlayers) {
    // All players have rolled, we can announce results
    // This will be handled by the admin or by a scheduled check
    setTimeout(async () => {
      const channel = interaction.channel;
      if (channel && 'send' in channel) {
        await channel.send('✅ All players have rolled! Results will be announced soon.');
      }
    }, 2000);
  }
}
