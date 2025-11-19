import { ChatInputCommandInteraction, SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import GameDatabase from '../database';
import { formatDate } from '../utils';

export const data = new SlashCommandBuilder()
  .setName('history')
  .setDescription('View past weekly winners');

export async function execute(interaction: ChatInputCommandInteraction, db: GameDatabase) {
  const winners = db.getAllWeeklyWinners();

  if (winners.length === 0) {
    return interaction.reply({
      content: '📜 No winners recorded yet!',
      ephemeral: true
    });
  }

  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('📜 D 1 Milhão - Winners History')
    .setDescription('Hall of Fame')
    .setTimestamp();

  // Show last 10 winners
  const recentWinners = winners.slice(0, 10);
  let historyText = '';

  recentWinners.forEach((winner, index) => {
    historyText += `**Week ${winner.weekId}**\n`;
    historyText += `👑 ${winner.username} - ${winner.rollValue.toLocaleString()}\n`;
    historyText += `📅 ${formatDate(winner.wonAt)}\n\n`;
  });

  embed.addFields({ name: '🏆 Recent Winners', value: historyText || 'No data', inline: false });

  if (winners.length > 10) {
    embed.setFooter({ text: `Showing 10 of ${winners.length} total winners` });
  }

  await interaction.reply({ embeds: [embed], ephemeral: false });
}
