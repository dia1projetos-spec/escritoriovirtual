# Escritório Virtual — base inicial

Login (e-mail/senha) → editor de avatar com roupas em camadas → sala com cenário onde o avatar anda.
Painel admin: cadastra usuários, roupas e cenários. Sem cadastro público.

## Configuração (uma vez)
1. **Firebase Console** → Authentication → Sign-in method → ative **E-mail/senha**.
2. **Firestore Database** → crie o banco → aba **Regras** → cole o conteúdo de `firestore.rules` → Publicar.
3. **Primeiro administrador (você):**
   - Authentication → Users → *Add user* (seu e-mail e senha) → copie o **UID**.
   - Firestore → coleção `users` → documento com ID = o UID, campos:
     `email` (string), `nome` (string), `role` = `admin`, `ativo` = true (boolean), `avatar` (map vazio).
4. **Cloudinary** → Settings → Upload → *Add upload preset* → nome `escritorio_unsigned`, Signing mode **Unsigned** → Salvar.
5. Rode com um servidor local (módulos ES não funcionam abrindo o arquivo direto):
   `npx serve .` ou extensão **Live Server** do VS Code. Depois, Firebase Hosting para publicar.

## Uso
- Entre em `index.html` → Painel admin → cadastre **peças** (comece pelo corpo base) e **cenários**.
- **Corpos:** cadastre por sexo (homem/mulher) e tipo (magro/médio/gordo). Pode haver vários por combinação.
- **Roupas:** cadastre a peça UMA vez e envie a versão desenhada para cada corpo (homem/mulher × magro/médio/gordo). O jogo usa automaticamente a versão do corpo escolhido; se não houver versão para aquele corpo, a peça não aparece. Para completar depois, use "Completar" e envie só as versões novas. Movimentos de roupa são enviados por versão de corpo.
- Ordem das camadas: corpo → calça → camisa → sapato → cabelo (em `app.html`, constante `ORDEM`).
- **Atualizou o projeto?** Republique também `firestore.rules` (agora inclui a coleção `corpos`).

## Segurança
- A **API Secret do Cloudinary nunca vai no front-end** (por isso o preset unsigned). Como ela foi colada em chat, **gere uma nova** em Cloudinary → Settings → API Keys.
- Quem se auto-cadastrar pela API do Firebase não entra: sem documento em `users`, as regras bloqueiam tudo e o app o desconecta.

## Duas áreas
- **Admin** (`admin.html`, `editor-sala.html`): só administradores. Cadastram usuários, corpos, roupas, movimentos, objetos (com ângulos) e salas.
- **Usuário** (`app.html`): escolhe o avatar, anda nas salas, conversa com quem está perto, usa o computador (mensagens) e organiza a própria sala, se o admin designou uma.

## Salas, objetos e movimentos
- **Tamanho padrão:** corpos, roupas e objetos (PNG/JPG/WebP) são convertidos automaticamente para 512×512. Objetos têm as margens transparentes cortadas e a base apoiada no chão; todos aparecem do mesmo tamanho na sala.
- **Objetos com ângulos:** no painel, cadastre o objeto enviando frente (obrigatório), direita, costas e esquerda de uma vez; todos mantêm a mesma proporção. Ao montar a sala, clique no objeto para escolher o ângulo, arraste para mover ou exclua. Para trocar os ângulos, use "Substituir".
- **Salas pessoais:** em Cenários, escolha o usuário no seletor. Só ele (e admins) vê a sala, e ele reorganiza os objetos pela área dele.
- **Movimentos:** na seção Movimentos, envie parado/andar/sentar para corpos e roupas (PNG, JPG, GIF ou WebP).
- **Chat:** aparece só para quem está perto; balão sobre o avatar e lista flutuante que some sozinha.
- **Computador:** mensagens entre usuários, com foto do avatar e nome; quem recebe pode excluir.
- **Republique `firestore.rules`** (novas coleções: perfis, presenca, mensagens, objetos).
- **Online agora:** no topo do jogo aparece a carinha de cada usuário logado, com uma luz verde. Clique na carinha para entrar na sala em que a pessoa está.
- **Computador:** a lista de destinatários vem dos usuários cadastrados (o admin sincroniza todos automaticamente ao abrir o painel ou o jogo).
- Salas pessoais aparecem para todos no seletor (com "sala de Fulano"); só o dono reorganiza os objetos.
