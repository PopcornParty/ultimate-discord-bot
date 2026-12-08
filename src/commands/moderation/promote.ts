import { SlashCommandBuilder, ChatInputCommandInteraction, GuildMember } from 'discord.js';
import { UltimateClient } from '../../client';
import { getStaffConfig, staffLog } from '../../systems/staff/permissions';

export default {
 data: new SlashCommandBuilder().setName('promote').setDescription('Promote a staff member').addUserOption(o=>o.setName('user').setDescription('Staff member').setRequired(true)),
 async execute(interaction: ChatInputCommandInteraction, client: UltimateClient) {
  const cfg=await getStaffConfig(interaction,client); if(!cfg) return;
  if(!cfg.promotionRoleId) return interaction.reply({content:'Set the promotion role in the dashboard first.',ephemeral:true});
  const target=await interaction.guild!.members.fetch(interaction.options.getUser('user',true).id);
  await target.roles.add(cfg.promotionRoleId,'Staff promotion');
  await staffLog(interaction,cfg.staffLogChannelId,`⬆️ <@${interaction.user.id}> promoted <@${target.id}>.`);
  await interaction.reply({content:`Promoted <@${target.id}>.`,ephemeral:true});
 }
};
