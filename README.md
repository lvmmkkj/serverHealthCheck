# ServerHealthCheck

A [Vencord](https://vencord.dev) plugin. Scores a Discord server's security and moderation setup from 0 to 100 and tells you exactly what to fix.

Right-click a server icon (or open the server name dropdown) and pick **Server Health Check**. With the VencordToolbox plugin on, the toolbox also has **Check servers I manage**, which lists all servers you own or manage from the least to the most protected.

🇧🇷 [Leia em português](#português)

## Features

- A score from 0 to 100 and a grade from A to F
- Problems sorted into **critical**, **warnings** and **suggestions**, each with a "How to fix" tip
- Checks: @everyone with Administrator or moderation permissions, @everyone able to ping everyone, too many admin roles, bots with Administrator, verification level, 2FA for moderators, explicit media filter, AutoMod, default notifications and slowmode in big servers, rules channel in Community servers, and channel overrides that give @everyone dangerous permissions
- **Copy report** copies a short summary you can paste in chat

### Settings

- **maxAdminRoles**: how many Administrator roles are fine before it counts as a problem (default 3)
- **largeServerThreshold**: member count from which the extra checks run (default 1000)

> Only what you can see is checked, so the score is most accurate in servers where you are staff.

## Installation

This is a third-party plugin, so Vencord has to be built from source ([official guide](https://docs.vencord.dev/installing/custom-plugins/)).

1. Install [Git](https://git-scm.com), [Node.js](https://nodejs.org) and pnpm (`npm i -g pnpm`).
2. Clone and set up Vencord:
   ```sh
   git clone https://github.com/Vendicated/Vencord
   cd Vencord
   pnpm install
   ```
3. Put this repository's files in `Vencord/src/userplugins/serverHealthCheck/`.
4. Run `pnpm build`, then `pnpm inject`.
5. Restart Discord and turn the plugin on under Settings → Vencord → Plugins.

To update, replace the files, run `pnpm build` again and press Ctrl+R in Discord.

---

## Português

Plugin para o [Vencord](https://vencord.dev). Dá uma nota de 0 a 100 para a segurança e moderação de um servidor do Discord e diz exatamente o que corrigir.

Clique com o botão direito no ícone de um servidor e escolha **Server Health Check**. Com o plugin VencordToolbox ativo, o menu de ferramentas do Vencord também tem **Check servers I manage**, que lista os servidores que você administra, do menos para o mais protegido.

### Instalação

Plugins de terceiros exigem o Vencord compilado a partir do código-fonte ([guia oficial](https://docs.vencord.dev/installing/custom-plugins/)).

1. Instale o [Git](https://git-scm.com), o [Node.js](https://nodejs.org) e o pnpm (`npm i -g pnpm`).
2. Baixe e prepare o Vencord:
   ```sh
   git clone https://github.com/Vendicated/Vencord
   cd Vencord
   pnpm install
   ```
3. Coloque os arquivos deste repositório em `Vencord/src/userplugins/serverHealthCheck/`.
4. Rode `pnpm build` e depois `pnpm inject`.
5. Reinicie o Discord e ative o plugin em Configurações → Vencord → Plugins.

---

Part of the Insights series by **lucas.vmm**, with [ServerInsights](https://github.com/lvmmkkj/serverInsights), [ServerHealthCheck](https://github.com/lvmmkkj/serverHealthCheck), [UserInsights](https://github.com/lvmmkkj/userInsights), [ChannelInsights](https://github.com/lvmmkkj/channelInsights) and [ServerTimeline](https://github.com/lvmmkkj/serverTimeline).

Made with help from Claude Code. Licensed under [GPL-3.0](LICENSE).

---

<!-- assinatura -->
Feito por **Lucas Vinicius de Moura Medeiros** ([lvmmkkj](https://github.com/lvmmkkj) · yngs_ · yngskkj · yangss666 · lucas.vmm) · [yngs.dev](https://yngs.dev)
