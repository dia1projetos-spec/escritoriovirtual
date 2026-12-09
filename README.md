# Escritório Virtual

Login (e-mail/senha) → sala com cenário onde o avatar anda, conversa por texto e por voz, usa o computador e organiza a própria sala.
Duas áreas: **Admin** (`admin.html`, `editor-sala.html`) e **Usuário** (`app.html`). Sem cadastro público.

## Configuração (uma vez)
1. **Firebase Console** → Authentication → Sign-in method → ative **E-mail/senha**.
2. **Firestore Database** → crie o banco → aba **Regras** → cole `firestore.rules` → Publicar. (Republique sempre que atualizar o projeto.)
3. **Primeiro administrador:** Authentication → Add user (seu e-mail/senha) → copie o **UID**. No Firestore, coleção `users`, documento com ID = UID: `email` (string), `nome` (string), `role` = `admin`, `ativo` = true (boolean).
4. **Cloudinary** → Settings → Upload → *Add upload preset* → nome `escritorio_unsigned`, Signing mode **Unsigned**.
   - Para o computador simulado abrir **PDF** e Word: Cloudinary → Settings → Security → ative *"Allow delivery of PDF and ZIP files"*.
   - Limites do plano gratuito: imagens/arquivos até ~10 MB e vídeos até ~100 MB. Use vídeos curtos.
5. Rode com um servidor local (`npx serve .` ou Live Server) e publique (Vercel). **Substitua sempre TODOS os arquivos**, inclusive `js/` e `css/`.

## Painel admin
- **Usuários:** cadastre pessoas; opcionalmente crie a sala pessoal dela a partir de uma *sala modelo* (copia fundo, área, portas, objetos) e com senha.
- **Avatares:** um avatar é um personagem **completo** (ex.: "Rick"). Crie o avatar, adicione **versões** (Social, Esportivo...) com a imagem de cada uma e envie os **movimentos** de cada versão (parado, andar, sentar). Marque a quem o avatar fica disponível: a pessoa só escolhe a versão, em "Meu visual".
- **Objetos:** tipos *móvel*, *decorativo* (fica em cima de outros), *eletrônico/computador* (mostra "Acessar") e *assento* (cadeira/sofá). Ângulos: frente, direita, costas, esquerda. Para assentos, envie também a imagem do boneco sentado (por versão de avatar), no mesmo enquadramento da cadeira.
- **Cenários:** fundo, dono, senha, "Editar sala" (área, objetos, portas, sentar) e **vídeo de transição** opcional (toca quando alguém entra nesta sala vindo de outra).
- Todos os envios de imagem aceitam **PNG, JPG, GIF e WebP**. PNG/JPG/WebP viram 512×512; em **JPG** o fundo liso das bordas é removido automaticamente. GIF é exibido no mesmo quadro (exporte quadrado).

## Ao montar uma sala (admin e dono)
Arraste para mover · bolinhas dos cantos/lados para aumentar, diminuir ou esticar · bolinha de cima para **girar** (Shift = passos de 15°; vale até de ponta-cabeça) · botões para ângulo, "Girar 90°", tamanho/giro padrão e excluir. Objetos decorativos ficam em cima de outros e acompanham quando o de baixo é movido.

## Para o usuário
- **Meu visual:** escolhe a versão do avatar (fica salva).
- **Convidados da sala:** o dono (no computador, em Configurações) e o admin (em Cenários) escolhem quem entra na sala sem senha; os demais precisam da senha.
- **Cadeiras:** quando há a imagem do boneco sentado, a imagem da cadeira some enquanto ele está sentado e volta ao levantar. Passe o mouse/toque → "Sentar aqui?". **Computador:** chegue perto → "Acessar" abre a tela de um computador simulado: *Arquivos* (pastas, texto, PDF, Word, vídeo; compartilhar com alguém; "Compartilhados comigo"), *Mensagens* e *Configurações* (fundo de tela e senha da sala).
- **Voz:** botão *Voz* liga o microfone; só quem está na mesma sala, perto e com a voz ligada se ouve. **Chat** por proximidade. **Tela cheia** e celular (câmera segue o avatar).

## Limites importantes
- **Senha de sala** é conferida no navegador (guardamos só um hash): barra o uso normal, mas pode ser contornada por quem mexe nas ferramentas do navegador. Proteção total exigiria Cloud Functions.
- **Voz** usa servidor STUN gratuito; em algumas redes pode precisar de TURN (`ICE` em `app.html`).
- Dados antigos de **corpos/roupas** continuam no Firebase, mas não são mais usados.

## App instalável (PWA) e notificações
- O site é um **PWA**: no Chrome/Edge/Android aparece o botão **Instalar app** (no login e no topo do jogo); no iPhone/iPad use Compartilhar → *Adicionar à Tela de Início*. O ícone é `icons/` (gerado da sua logo).
- **Notificações:** ao entrar, o app pergunta se a pessoa quer ativar. Em *Computador → Configurações* ela escolhe receber avisos de **novas mensagens** e/ou de **quem ficar online**, e pode enviar um teste.
- **Com o app aberto ou em segundo plano**, os avisos funcionam sem nenhuma configuração extra.
- **Com o app FECHADO** (push de verdade no celular) é preciso um passo a mais, porque alguém precisa enviar o aviso:
  1. Firebase Console → Configurações do projeto → *Cloud Messaging* → *Web Push certificates* → **Generate key pair** → copie a chave e cole em `VAPID_KEY` no arquivo `js/firebase.js`.
  2. Instale o Firebase CLI e, na pasta do projeto, rode `firebase login` e `firebase deploy --only functions` (usa o código de `functions/`). **Exige o plano Blaze** (pago por uso; para poucos usuários costuma ficar dentro da cota gratuita).
  3. Publique as regras novas (`fcmTokens`).
  No iPhone, notificações só funcionam com o app instalado na tela inicial (iOS 16.4 ou mais novo).

## Outras novidades
- **Organizar sala:** o painel agora é **flutuante**: arraste pelo título e minimize. No celular fica embaixo, pequeno.
- **Esticar objetos:** puxe **qualquer ponto das bordas** (não só as bolinhas) para esticar na horizontal ou vertical; cantos mantêm a proporção; bolinha de cima gira.
- **Cadeiras:** a imagem da cadeira some enquanto alguém está sentado, tanto com a imagem "boneco sentado na cadeira" quanto quando o avatar tem só a animação *sentar*.
- **Links no computador:** *Computador → Links* guarda sites e ferramentas na área de trabalho, com figura de ícone. O admin pode marcar "visível no computador de todos"; excluir remove de todos os computadores. Links do YouTube e do Vimeo **tocam dentro do computador**; outros sites abrem numa janela se permitirem (senão, "Abrir em nova aba").
- **Login e painel admin** redesenhados e responsivos.
