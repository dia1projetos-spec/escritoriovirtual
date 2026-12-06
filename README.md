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
- **Republique `firestore.rules`** (novas coleções: perfis, presenca, mensagens, objetos).
- **Online agora:** no topo do jogo aparece a carinha de cada usuário logado, com uma luz verde. Clique na carinha para entrar na sala em que a pessoa está.
- Salas pessoais aparecem para todos no seletor (com "sala de Fulano"); só o dono reorganiza os objetos.

## Novidades (objetos, computador, senhas, voz)
- **Tipos de objeto** (no cadastro): *Móvel/estrutura*, *Decorativo* (pode ser colocado em cima de outros, como um vaso sobre a mesa; ao mover a mesa, o que está em cima vai junto) e *Eletrônico/computador*. Um objeto com "computador" no nome também vale como computador.
- **Computador = objeto na sala.** Ao chegar perto aparece o botão **Acessar**; cada usuário abre o PRÓPRIO computador (mensagens recebidas, escrever, e "Minha sala" para trocar a senha da sala). Coloque um computador em cada sala (no editor de sala ou na sala modelo).
- **Salas com senha e sala pessoal:** em *Cenários*, escolha o dono e defina a senha (ou use "Definir senha" na linha). Ao cadastrar um usuário, escolha uma *sala modelo* para criar a sala pessoal dele automaticamente (copia fundo, área, portas, pontos de sentar e objetos) e, se quiser, a senha da sala. O dono entra sem senha, o admin também.
  - **Importante:** a senha é conferida no navegador (guardamos só um hash). Ela barra o uso normal, mas quem sabe mexer nas ferramentas do navegador consegue contornar. Para proteção total seria preciso Cloud Functions (plano pago do Firebase).
- **Tela cheia e celular:** botão *Tela cheia* (no iPhone vira modo imersivo, que esconde a barra). Em tela estreita a sala dá zoom e a câmera segue o avatar.
- **Voz:** botão *Voz* liga o microfone (WebRTC, de pessoa para pessoa). Só ouve/é ouvido quem está na mesma sala, perto, e com a voz ligada; o volume cai com a distância. *Mutar* silencia. O avatar de quem fala acende em verde. Usa servidor STUN público; em algumas redes (corporativas, 4G) pode ser necessário um servidor TURN (`ICE` em `app.html`).
- Republique `firestore.rules` (nova coleção `voz`; o dono da sala também pode alterar a senha dela).

## Avatares pelo admin, cadeiras e redimensionar objetos
- **Avatar é do admin.** Em *Avatares das pessoas*, escolha a pessoa, o corpo e crie versões (roupas diferentes). A pessoa só escolhe a versão em *Meu visual*; a escolha fica salva. Para outra versão, repita com a mesma pessoa e o mesmo corpo. Quem ainda não tem avatar criado aqui continua com o avatar antigo.
- **Cadeiras (assentos):** cadastre o objeto com tipo *Assento*. Ao passar o mouse (ou tocar) aparece "Sentar aqui?". Para a imagem do boneco sentado, use *Enviar imagem de sentado*: escolha a cadeira e o boneco (uma versão de uma pessoa, ou só um corpo), com a imagem no MESMO enquadramento da cadeira. Sem imagem de sentado, o boneco usa a animação "sentar" (ou a imagem normal) por cima da cadeira. Uma cadeira só aceita uma pessoa por vez.
- **Redimensionar objetos:** ao selecionar um objeto aparecem bolinhas. Cantos mudam o tamanho mantendo a proporção; lados esticam só na horizontal ou só na vertical. "Tamanho padrão" volta ao original.
- **Tela cheia:** os painéis agora aparecem também em tela cheia.
- Republique `firestore.rules` (nova coleção `avatares`; o usuário não edita mais o próprio avatar).
