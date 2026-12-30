// Sample plugin — shows the shape a plugin must export. Safe to delete.
// .plugin install hello-sample.plugin.js  then  .plugin activate hello-sample
module.exports = {
  manifest: { name: 'hello-sample', version: '1.0.0', author: 'ARIYAN', permissions: [] },
  commands: [
    {
      name: 'hellosample',
      alias: ['plugindemo'],
      category: 'plugin',
      description: 'demo plugin command',
      permissions: [], // e.g. ['owner'] or ['group']
      run: async (ctx) => ctx.reply('👋 Hello from a plugin! This command came from plugins/available/hello-sample.plugin.js')
    }
  ]
};
