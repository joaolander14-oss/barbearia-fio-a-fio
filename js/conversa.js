// Falas dos clientes. Cada conversa tem duas respostas: [o que você diz, o que o cliente devolve, efeito no humor].
const c = (pergunta, boa, volta1, ruim, volta2, h1 = 1, h2 = -1) => [pergunta, [boa, volta1, h1], [ruim, volta2, h2]];
export const CONVERSAS = [
  c('Você corta há muito tempo?', 'Desde menino.', 'Então tô em boas mãos.', 'Comecei ontem.', 'Ontem?! Capricha, pelo amor.'),
  c('Viu o jogo ontem?', 'Vi. Roubado!', 'Roubado demais! Gente boa você.', 'Nem ligo pra futebol.', 'Hum. Então corta calado.'),
  c('Essa máquina tá amolada?', 'Amolei hoje cedo.', 'Aí sim.', 'Mais ou menos.', 'Se puxar eu grito.'),
  c('O preço é esse mesmo?', 'É o da tabela, chefe.', 'Tá certo, tabela é tabela.', 'Pra você faço um agrado.', 'Opa! Volto semana que vem.', 0, 1),
  c('Posso contar um segredo?', 'Sou um túmulo.', 'Eu uso tintura desde os trinta.', 'Melhor não.', 'Ingrato.'),
  c('Quanto tá o pão na praça?', 'Pela hora da morte.', 'Nem me fale…', 'Não compro pão.', 'Come o quê, então? Esquisito.', 1, 0),
  c('Tá quente aqui, né?', 'Já já ligo o vento.', 'Deus te ouça.', 'É o verão, ué.', 'Grosso.'),
  c('Acha que isso disfarça a idade?', 'Vai sair dez anos mais novo.', 'Ha! Gostei.', 'Milagre é outra loja.', 'Que sinceridade, hein.'),
  c('Meu cunhado corta mais barato.', 'E por que veio aqui?', '…Porque ele estraga.', 'Vai lá nele.', 'Também não precisa ofender.'),
  c('Você acredita em assombração?', 'Só na do fiado.', 'Ha! Essa assusta mesmo.', 'Claro que não.', 'Pois a minha sogra existe.', 1, 0),
  c('Qual time você torce?', 'O mesmo que o seu.', 'Homem de bom gosto!', 'O que ganhar.', 'Vira-casaca não tem vez comigo.'),
  c('Esse espelho é novo?', 'Limpei hoje.', 'Tá brilhando mesmo.', 'É o mesmo de sempre.', 'Então sou eu que tô mais bonito.', 1, 1),
  c('Sabe fazer penteado de casamento?', 'É minha especialidade.', 'Guarda uma data pra mim.', 'Só se for o meu.', 'Boa sorte pra noiva.', 1, 0),
  c('Será que chove hoje?', 'Meu joelho diz que sim.', 'Joelho não erra.', 'Não sou do tempo.', 'É, nem de conversa.'),
  c('Já pensou em abrir outra loja?', 'Primeiro pago esta.', 'Juízo. Gostei.', 'Vou abrir dez.', 'Abre o olho primeiro.', 1, 0),
  c('Cortar cabelo cansa?', 'Só quando mexe muito.', 'Entendi o recado. Parado.', 'Cansa é ouvir história.', 'Então não conto a minha!'),
  c('Você lava essa capa?', 'Toda semana, religiosamente.', 'Limpeza é tudo.', 'Que capa?', 'Ai, meu Deus.'),
  c('O que você fazia antes?', 'Tosava ovelha.', 'Bééé! Gostei de você.', 'Nada de mais.', 'Que homem misterioso.', 1, 0),
  c('Meu cabelo tá caindo?', 'Cai só o que eu corto.', 'Ufa. Que alívio.', 'Tá ficando um descampado.', 'Não precisava dizer assim.'),
  c('Gosta de cachorro?', 'Demais.', 'O meu se chama Ministro.', 'Prefiro gato.', 'Hum. Vou pensar sobre você.'),
  c('Essa música é boa, né?', 'Aumento pra você.', 'Aí sim, barbeiro de cultura.', 'Já não aguento mais.', 'Então muda, ué.', 1, 0),
  c('Dá pra terminar antes das cinco?', 'Dá, com capricho.', 'Capricho é o que importa.', 'Só se sair torto.', 'Então deixa dar seis.', 1, 0),
  c('Você corta o próprio cabelo?', 'Com dois espelhos.', 'Coragem, hein.', 'Deus me livre.', 'E quer cortar o meu?!'),
  c('Conhece o dono da padaria?', 'Corto o cabelo dele.', 'Então pede desconto no sonho.', 'Nunca vi.', 'Ele é careca, por isso.', 1, 0),
  c('Será que esse corte pega bem na missa?', 'O padre vai pedir igual.', 'Ha! Amém.', 'Reza primeiro.', 'Que medo é esse?'),
];

export const PAPO = [
  'Esse rádio só pega uma música?', 'Devagar que o fio é de estimação.', 'Choveu lá pros lados da feira, viu?', 'Capricha que hoje eu tenho forró.',
  'Meu vizinho ficou de queixo caído da última vez.', 'Se eu cochilar, me acorda.', 'O ônibus demorou quarenta minutos hoje.', 'Aqui tem um cheiro bom de loção antiga.',
  'Meu pai me trazia aqui… ou era na outra esquina?', 'Quando eu era novo isso custava uma moeda.', 'Coça atrás da orelha, mas eu aguento.', 'Se a minha cara ficar boa, eu indico.',
  'Tô precisando mesmo de um trato.', 'Semana que vem tem quermesse.', 'O preço do gás subiu de novo.', 'Sonhei que eu era careca. Que susto.',
  'Essa cadeira é confortável demais.', 'Se ligarem, diz que não tô.', 'Meu time só me dá desgosto.', 'Tem gente que corta em casa. Loucura.',
  'Cuidado com a minha pinta.', 'Hoje acordei com o galo.', 'A feira tava uma confusão só.', 'Você viu o buraco na rua? Cabe um fusca.',
  'Meu neto quer corte com desenho. Vai entender.', 'Tá ouvindo? É o carro da pamonha.', 'Depois daqui vou tirar retrato.', 'Faz tempo que eu não relaxo assim.',
  'Barbearia boa é a que tem fofoca.', 'O prefeito passou de cabelo novo, viu?', 'Se ficar bom, trago a família toda.', 'Ai, que soninho.',
  'O calor tá de derreter pente.', 'Meu último barbeiro se aposentou. Não me abandona.', 'Essa tesoura faz um barulhinho gostoso.', 'Não repara no redemoinho, ele é teimoso.',
  'Tô de dieta. Não fala em coxinha.', 'Comprei um sapato que aperta.', 'Hoje é aniversário da patroa. Nem me lembre… lembrei!', 'Será que boto fé no bicho hoje?',
  'Um dia ainda aprendo a tocar sanfona.', 'O sino da igreja tocou fora de hora.', 'Minha orelha é meio de abano, disfarça aí.', 'Gosto de barbeiro que não tem pressa.',
];

export const ERRO = [
  'Ei! Aí não era pra cortar!', 'Tô sentindo vento onde não devia…', 'Rapaz, esse pedaço ia ficar!', 'Calma, chefe! Olha o retrato!',
  'Isso foi um tufo inteiro?!', 'Meu cabelo, meu patrimônio!', 'Devagar com o andor!', 'Eu vi passar voando, hein.',
  'Olha o papel antes de meter a máquina!', 'Ai, ai, ai… vai aparecer.', 'Cê tá cortando ou capinando?', 'Era aparar, não era tosar!',
  'Minha mãe não vai me reconhecer.', 'Se der buraco, eu choro.', 'Confere o pente, pelo amor de Deus.',
];

// cumprimento e manias de cada freguês
export const PESSOAL = {
  'Letícia': { oi: ['Oi! Marquei horário… mentira, vim no susto.', 'Cheguei! Hoje eu quero sair outra.'], papo: ['Tenho casamento sábado.', 'Vi um vídeo e me apaixonei pela cor.', 'Meu cabelo tem vontade própria.'] },
  'Dona Neusa': { oi: ['Boa tarde, minha filha… meu filho.', 'Vim fazer o cabelo pro almoço de domingo.'], papo: ['Meu neto passou no concurso.', 'Faço cabelo toda quinzena há vinte anos.', 'Trouxe revista pra mostrar.'] },
  'Camila': { oi: ['Oi, tudo certo?', 'Tô precisando me cuidar.'], papo: ['Saí do plantão agora.', 'Se ficar bom eu volto com a minha irmã.', 'Meu cabelo anda ressecado.'] },
  'Priscila': { oi: ['Olá! Posso sentar?', 'Vim dar um trato no visual.'], papo: ['Tenho entrevista amanhã.', 'Quero algo prático de secar.', 'Na última vez cortaram demais.'] },
  'Jéssica': { oi: ['E aí! Bora ousar?', 'Cheguei com foto e tudo.'], papo: ['Quero cor que apareça de longe.', 'Minha mãe vai infartar.', 'Vou num show hoje.'] },
  'Tia Lurdes': { oi: ['Ô de casa!', 'Cheguei, e com fome.'], papo: ['Trouxe pão de queijo.', 'Sabe a novela? Não me conta.', 'Branco não quero nenhum.'] },
  'Rafaela': { oi: ['Oii!', 'Cheguei no salão certo?'], papo: ['Faço faculdade de design.', 'Tô deixando crescer faz dois anos.', 'Só as pontas… ou não.'] },
  'Seu Ananias': { oi: ['Boa tarde, meu filho.', 'Cheguei. Devagar, mas cheguei.'], papo: ['No meu tempo barbeiro também arrancava dente.', 'Fui músico de banda, sabia?', 'Minhas costas anunciam chuva.', 'Guardo meu primeiro pente até hoje.'] },
  'Tonho da Feira': { oi: ['Olha o freguês! Fresquinho!', 'Vim correndo, deixei a banca com o menino.'], papo: ['A manga tá um mel essa semana.', 'Três por dez, quem vai querer… desculpa, é o costume.', 'Acordo às três da manhã todo santo dia.'] },
  'Valdeci': { oi: ['E aí, beleza?', 'Fala, mestre.'], papo: ['Tô juntando pra trocar a moto.', 'Meu chefe nem sabe que eu saí.', 'Fim de semana tem pescaria.'] },
  'Professor Ubiratã': { oi: ['Boa tarde. Com licença.', 'Saudações, meu caro artesão.'], papo: ['Sabia que barbeiro é ofício milenar?', 'Tenho quarenta provas pra corrigir.', 'A palavra “tesoura” tem uma história curiosa.', 'Simetria é tudo, na geometria e no cabelo.'] },
  'Jurandir': { oi: ['Opa.', 'Tem vaga? Tem. Ótimo.'], papo: ['Sou de pouca conversa.', '…', 'Pode caprichar em silêncio.'] },
  'Zé do Gás': { oi: ['Olha o gááás! Brincadeira, hoje é folga.', 'Salve, barbeiro!'], papo: ['Subo escada com botijão o dia inteiro.', 'Meu caminhão tem uma musiquinha que não sai da cabeça.', 'Cachorro nenhum gosta de mim.'] },
  'Dona Cida': { oi: ['Boa tarde, meu bem.', 'Cheguei! Guardou meu lugar?'], papo: ['Deixei o feijão no fogo… não, desliguei.', 'Vou te trazer um bolo de fubá.', 'Você soube da filha da Marli? Depois te conto.', 'No bingo de sexta eu ganhei uma panela.'] },
  'Maristela': { oi: ['Oi! Quero mudar o visual.', 'Hoje é o dia da mudança.'], papo: ['Terminei o namoro. Corta com vontade.', 'Vi esse corte numa revista.', 'Se ficar lindo eu posto a foto.'] },
  'Kauã': { oi: ['Oi, tio.', 'Minha mãe mandou caprichar.'], papo: ['Posso levar um fio de lembrança?', 'Fiz um gol de bicicleta. Quase.', 'Tio, essa máquina faz cócega?', 'Na escola todo mundo vai olhar.'] },
  'Seu Orlando': { oi: ['Meus respeitos.', 'Vim no horário de sempre.'], papo: ['Fui carteiro trinta e dois anos.', 'Sei o nome de todo cachorro do bairro.', 'Dominó sem roubo não tem graça.'] },
  'Nivaldo': { oi: ['Fala, meu chapa.', 'Tô precisando de um milagre.'], papo: ['Trabalho de vigia, durmo de dia.', 'Tomei sete cafés hoje.', 'Minha mulher disse que eu tava parecendo um ouriço.'] },
  'Bia': { oi: ['Oii, tudo bem?', 'Cheguei! Tô animada.'], papo: ['Vou dançar na festa da escola.', 'Depois quero um picolé.', 'Meu gato dorme no meu cabelo.'] },
  'Edmilson': { oi: ['Boa, patrão.', 'Vim direto da obra, repara não.'], papo: ['Tem cimento até no meu pensamento.', 'Capacete acaba com qualquer penteado.', 'Levantei um muro inteiro hoje cedo.'] },
  'Juninho do Pão': { oi: ['E aí, tio! Trouxe pão não.', 'Oi! É rapidinho?'], papo: ['Entrego pão de bicicleta, sem as mãos.', 'Quero ficar igual jogador.', 'Não conta pra minha mãe se eu chorar.'] },
};

// reação quando você pega cada coisa e começa a usar
export const AO_USAR = {
  tesoura: ['Tesoura é coisa de artista.', 'Esse tec-tec me dá sono.', 'Cuidado com a orelha.', 'Vai na calma da tesoura.'],
  desbaste: ['Tirando o volume, é?', 'Desbasta, que tá um capacete.', 'Essa tem dente, hein.'],
  navalha: ['Navalha! Não vou nem respirar.', 'Mão firme, pelo amor.', 'Você tomou café demais hoje?', 'Essa aí brilha que assusta.'],
  maquina: ['Bzzz… adoro esse barulho.', 'Confere o número do pente.', 'Lá vem a colheitadeira.', 'Essa máquina ronca bonito.'],
  acabamento: ['Capricha no contorno.', 'O pezinho é a assinatura.', 'Cosquinha na nuca!'],
  pente: ['Penteia devagar que embaraça.', 'Minha mãe penteava puxando mais.'],
  spray: ['Ui, gelado!', 'Não é pra lavar, é só molhar.', 'Pegou no meu olho! Brincadeira.'],
  secador: ['Que ventania boa.', 'Tô me sentindo em comercial.', 'Quente, quente!'],
  gel: ['Gel dos bons?', 'Deixa durinho que eu gosto.'],
  tinta: ['Ninguém precisa saber dessa tinta.', 'Se manchar a testa, eu choro.'],
  alcool: ['Lá vem a ardência.', 'Sopra depois!'],
  tonico: ['Se crescer mesmo, compro um litro.', 'Cheiro de farmácia antiga.'],
  chapinha: ['Cuidado que isso queima!', 'Liso escorrido, vamos ver.'],
  babyliss: ['Cachinho de anjo, é?', 'Enrola bem enroladinho.'],
  esponja: ['Faz o twist caprichado.', 'Gira que forma o desenho.'],
  pomada: ['Só um dedinho de pomada.', 'Pomada cheirosa, hein.'],
  descolorante: ['Vou ficar platinado! Coragem.', 'Tá ardendo o couro… ou é o medo?'],
  escova: ['Escova pra dar volume.', 'Faz tempo que não me escovam assim.'],
  talco: ['Cof, cof! Virei pastel enfarinhado.', 'Talquinho de neném.'],
  locao: ['Ah, loção pós-barba!', 'Cheirando a domingo.'],
  espuma: ['Fiquei parecendo Papai Noel.', 'Não põe no meu nariz.'],
  medidor: ['Vai medir meu juízo também?', 'Isso é que é precisão.'],
  presilha: ['Grampo? Que chique.', 'Parece salão de madame.'],
  espanador: ['Tira esses fios que pinicam.', 'Faz cócega!'],
};

export const NOTAS = [
  [90, ['Tá é bonito! Fica com o troco.', 'Nasci de novo!', 'Vou casar outra vez com um corte desses.', 'Obra de arte. Pode assinar.', 'Nem minha mãe me fez tão bonito.', 'O retrato ficou com inveja.']],
  [70, ['Ficou bom. Volto outro dia.', 'Gostei, tá decente.', 'Passa na feira sem vergonha.', 'Tá aprovado.', 'Só um fiozinho rebelde, mas passa.']],
  [50, ['Mais ou menos… pago metade.', 'De longe tá ótimo.', 'No escuro ninguém nota.', 'Metade do corte, metade do dinheiro.']],
  [25, ['Isso não foi o que eu pedi. Não pago!', 'Você olhou o retrato de cabeça pra baixo?', 'Vou ter que explicar isso em casa.', 'Que coisa, hein.']],
  [0, ['Vou ter que usar chapéu um mês!', 'Chama a polícia do cabelo!', 'Eu entrei gente e saio coco.', 'Nunca mais! Até a próxima.']],
];

export const DESPEDIDA = ['Até mais ver.', 'Fica com Deus.', 'Tchau, mestre!', 'Semana que vem tô aí.', 'Lembrança pra família.', 'Fui!'];

// quem espera no banco
export const BANCO = [
  'Ainda demora muito?', 'Essa revista é de que ano?', 'Depois sou eu, viu?', 'Vou cochilar aqui, me chama.', 'Aumenta o rádio aí!',
  'Tá ficando bom, hein.', 'Eu não deixava fazer isso comigo.', 'Minha vez não chega nunca.', 'Tem água aí?', 'Esse banco é duro, viu.',
  'Capricha nele, que ele tem entrevista.', 'Olha, sobrou um tufo ali.', 'Já varreu hoje?', 'Cheguei primeiro que o calor.',
];

export const PEDIDO_EXTRA = {
  alisar: 'E alisa o que ficar, na chapinha.', cachear: 'E quero uns cachos, no babyliss.',
  platinar: 'E descolore: quero platinado.', modelar: 'E finaliza com pomada.',
};
