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
- **Roupas:** cadastre dizendo para qual sexo/tipo servem (ou "todos"). O editor só mostra as compatíveis.
- Ordem das camadas: corpo → calça → camisa → sapato → cabelo (em `app.html`, constante `ORDEM`).
- **Atualizou o projeto?** Republique também `firestore.rules` (agora inclui a coleção `corpos`).

## Segurança
- A **API Secret do Cloudinary nunca vai no front-end** (por isso o preset unsigned). Como ela foi colada em chat, **gere uma nova** em Cloudinary → Settings → API Keys.
- Quem se auto-cadastrar pela API do Firebase não entra: sem documento em `users`, as regras bloqueiam tudo e o app o desconecta.

## Salas, objetos e movimentos
- **Objetos:** cadastre no painel (PNG transparente + largura em % da sala).
- **Cenários:** envie o fundo e clique em **Editar sala** para marcar a área caminhável, posicionar objetos, portas (para outra sala) e pontos de sentar. Salve.
- **Movimentos:** na seção Movimentos, escolha um corpo ou roupa e envie a animação (parado, andar, sentar) em PNG, JPG, GIF ou WebP. Sem animação cadastrada, o sistema usa a imagem base (com balanço simulado ao andar).
- Republique `firestore.rules` (agora inclui `objetos`).
