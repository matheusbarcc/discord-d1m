import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import GameDatabase from '../database';
import { getCurrentWeekId, formatDate } from '../utils';

export const data = new SlashCommandBuilder()
  .setName('announce-winner')
  .setDescription('Announce the winner of the current week (Admin only)')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction: ChatInputCommandInteraction, db: GameDatabase) {
  const weekId = getCurrentWeekId();
  const rolls = db.getRollsForWeek(weekId);

  if (rolls.length === 0) {
    return interaction.reply({
      content: '❌ No rolls found for this week!',
      ephemeral: true
    });
  }

  // Get the highest roll (already sorted DESC in database query)
  const winningRoll = rolls[0];
  const winner = interaction.client.users.cache.get(winningRoll.userId);
  const winnerName = winner?.username || 'Unknown';

  // Save weekly winner
  db.addWeeklyWinner(weekId, winningRoll.userId, winnerName, winningRoll.value);

  const embed = new EmbedBuilder()
    .setColor(0xFFD700)
    .setTitle(`🏆 Week ${weekId} Winner!`)
    .setDescription(`Congratulations to this week's champion!`)
    .addFields(
      { name: '👑 Winner', value: winnerName, inline: true },
      { name: '🎲 Winning Roll', value: winningRoll.value.toLocaleString(), inline: true },
      { name: '📊 Total Players', value: rolls.length.toString(), inline: true }
    )
    .setTimestamp()
    .setFooter({ text: 'D 1 Milhão - Weekly Winner' });

  if (winner?.avatarURL()) {
    embed.setThumbnail(winner.avatarURL()!);
  }

  // Show top 3
  if (rolls.length >= 2) {
    const top3Text = rolls.slice(0, 3).map((roll, idx) => {
      const user = interaction.client.users.cache.get(roll.userId)?.username || 'Unknown';
      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
      return `${medal} **${user}**: ${roll.value.toLocaleString()}`;
    }).join('\n');

    embed.addFields({ name: '🏅 Top 3', value: top3Text, inline: false });
  }

  await interaction.reply({
    content: `<@${winningRoll.userId}> wins this week!`,
    embeds: [embed]
  });
}
