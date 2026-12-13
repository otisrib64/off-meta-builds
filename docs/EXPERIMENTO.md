# Interesse OFF-META do Heitor · decisão de revisão

O ranking de referência continua como padrão. No serviço privado, “Me surpreenda” permite alternar entre Padrão, Afinidade mecânica, Feed do Heitor e Feed sem popularidade da build. A escolha dura a sessão. As opções MCP de recommend_builds são current, mechanical, feed e feedNoPick em model. O ranking objetivo tem precedência. As alternativas incluem ideias incompletas com rota conhecida para investigação e excluem famílias já avaliadas. Use get_build para conferir pendências.

O interesse inteiro de 0 a 5 tem revisão própria em set_interest, remove_interest e list_interests. Zero é uma avaliação. Remoção grava null. A diversão pós-jogo continua opcional em set_rating, de 1 a 10 meios pontos. O replay de diversão exclui interesses. Os dados do Heitor ficam em diretório privado separado do perfil padrão.

## Reprodução

Base 6e6a232 de feat/gabinete-da-meta. [Revisão, guia e instruções](https://github.com/otisrib64/off-meta-builds/tree/docs/revisao-heitor-2026-12-12/docs/revisao-heitor-2026-12-12) e [definição original](https://github.com/Heitor1234/off-meta-builds/tree/fbfff0926557ab58ed9eb2c8268187ec03a778f0/dados-notas). O anexo de Revisao.pdf reproduz integralmente o texto das 19 páginas de OFF-META-Astra.pdf. A planilha original não estava disponível. Conferi a ordem e os alvos do CSV Modelo com os outros CSVs e o export. O catálogo auxiliar contém 272 itens.

Use Node 22.22, Python 3.12+ e Chrome. Execute na raiz. Mantenha o diretório privado fora do checkout.

```sh
npm ci
private_dir=$(mktemp -d)
git fetch https://github.com/Heitor1234/off-meta-builds.git fbfff0926557ab58ed9eb2c8268187ec03a778f0
git archive fbfff0926557ab58ed9eb2c8268187ec03a778f0 dados-notas | tar -x -C "$private_dir"
dados="$private_dir/dados-notas"
python3 scripts/audit-heitor.py "$dados"
node scripts/heitor.js "$dados"
node scripts/heitor.js "$dados" --test
npm test
npm run demo
export OFF_META_DIR="$private_dir/profile"
node scripts/import-interest.js "$dados/ratings-export-2026-12-12.json"
npm start
```

Use o mesmo OFF_META_DIR no processo MCP. A importação preserva a sequência e ignora reenvios idênticos. O replay temporal usa os timestamps originais do arquivo. O SQLite registra a hora local da importação. Para reverter, selecione Padrão, pare os processos e volte à branch feat/gabinete-da-meta com o perfil anterior. Guarde o diretório privado para preservar os novos eventos. Nenhuma migração do perfil original é necessária.

## Auditoria

384 eventos set únicos, 371 builds, 60 campeões, 13 revisões, média 4,20. Contagens de 0 a 5 iguais a 0, 14, 15, 60, 76 e 206. A ordem original corresponde à primeira criação. Ordenar pela última edição mudaria 83 posições. As 371 cobrem 8,9% do catálogo. Em criadores, 67/83 máximas contra 139/288 nas demais fontes. A seleção inicial e o momento da sessão confundem essa diferença. Todos os IDs foram resolvidos. Conceito, núcleo, posição, camada, jogos, WR e pick do catálogo coincidiram nos 384 snapshots.

Patch 16.24.1. Das 273 com estatística, 223 são núcleos estatísticos, 44 páginas de runas e 6 META ou variantes. 269 indicam ranqueadas globais e 4 mineração sem região explícita. Fila exata, elo, cobertura BR e denominador de família conjunta continuam desconhecidos. As outras 98 são 83 de criadores e 15 da curadoria. A frequência da rota usa role_rate no campeão e a do campeão usa percentil estimado por volume. A frequência condicional de família exigiria partidas elegíveis na mesma população. Não combinamos esses agregados. R, P e E faltam em 371 casos, D em 225 e rota em 217. A nota neutra desses três sinais constantes soma 20,5 pontos e não discrimina candidatos. O pick de núcleo ou página só serve como aproximação no feed experimental.

Sete casos 1/1 e um 2/2. Wilson 95% para uso dá [20,65%,100%] e [34,24%,100%]. As médias posteriores de Jeffreys são 75% e 83,33%. Ambas deixam grande incerteza. Wilson superior é conservador para raridade. Ausência e baixa cobertura recebem desconhecido. Sem timelines, o pico é teórico. Spearman WR × interesse −0,0767 e Pearson −0,0798. Uso × interesse +0,2661 nas 223 estatísticas e −0,0152 após centralizar postos relativos em 62 grupos com 194 observações. Penalizar popularidade pode capturar a composição das rotas.

## Experimento

Referência em pontos = 39,5D + 30R + 14,5T + 6P + 5C + 5E com sinais unitários. O vetor do guia dá 83,825. Diferença máxima entre reconstrução e base no teste igual a zero. O motor usa Jaccard 40%, runa 25% e conceito 35% frente à META mais próxima na rota, sem prêmio por ordem. O atual desconta tamanho e concentração. Comparação de scores sobre os mesmos julgados, incluindo Laboratório. Só 18 dos 75 passariam a elegibilidade de produção. Essa comparação não estima o desempenho de uma sessão real.

A cada corte, reconstruímos o estado por evento, com alvos no fim do bloco e treino congelado no início. Primeiras 96 como aquecimento, quatro blocos de 50 até 296, depois teste único de 75 com 22 máximas e 54 ≥4. Uma família previamente vista saiu no quarto bloco, nenhuma no teste. Família agrupa campeão, rota, conceito, núcleo sem ordem e keystone. Sem médias futuras, nomes, revisão ou alvo como atributo. O catálogo é uma fotografia única. Não há histórico de exposições anteriores ao export.

O feed adapta ALGORITMO.md com percentis, afinidade ponderada por log(1+n), exploração por conceito, novidade por campeão, diversidade contra itens escolhidos, fadiga por campeão com meia-vida 20 e desconto META de 0,10. Vitória usa prior 10/20. A raridade usa −log10 do pick observado. Autor ausente não é evidência de raridade. Não repetimos a penalidade por pick nem reservamos uma segunda cota de exploração. A afinidade alternativa usa média de desvios de conceito, itens, keystone e posição em relação à média histórica, encolhidos por n/(n+8), com um exemplo por família. A variante com fonte adiciona camada. Os motivos mostram os dois desvios de maior módulo antes da média. A variante diversa soma 0,04 × diversidade. A média global empata, então usamos 500 permutações determinísticas. Outros empates dependem do desempate implementado. A média de conceito isolada é especialmente sensível a empates.

NDCG usa ganho 2 elevado às estrelas menos 1. P5 e P4 são as frações de máximas e de notas ≥4 no Top 10. Diversidade é a fração de conceitos distintos no Top 10. Cobertura de famílias Top 10 é 20,1% em desenvolvimento e 13,3% no teste para todos. As duas primeiras colunas são médias progressivas. As demais usam o teste.

|Modelo|Dev @10|Dev @20|NDCG@10|NDCG@20|P5|P4|Diversidade|
|---|---:|---:|---:|---:|---:|---:|---:|
|global|0.714|0.715|0.539|0.537|0.289|0.718|0.422|
|concept|0.628|0.685|0.35|0.441|0.2|0.4|0.1|
|raw|0.687|0.721|0.797|0.701|0.7|1|0.5|
|current|0.681|0.733|0.781|0.689|0.7|1|0.5|
|mechanical|0.764|0.675|0.769|0.653|0.6|0.8|0.5|
|diverse|0.658|0.681|0.654|0.576|0.4|0.6|0.5|
|source|0.738|0.675|0.779|0.658|0.6|0.8|0.5|
|feed|0.636|0.654|0.684|0.603|0.6|0.8|0.4|
|noSource|0.679|0.659|0.614|0.562|0.6|0.8|0.4|
|noWin|0.646|0.662|0.688|0.636|0.6|0.8|0.4|
|noRare|0.74|0.719|0.806|0.722|0.7|0.8|0.5|
|>=4|54|54|

A afinidade mecânica superou o atual no desenvolvimento em @10 e perdeu no teste. Intervalos percentis de 1.000 reamostragens pareadas por família para a diferença em NDCG@10 frente ao atual foram [−0,320, +0,248] para mechanical e [−0,452, +0,185] para feed. Reamostramos as ordens fixas, sem retreinar. Não medem incerteza entre pessoas. Uma ideia de crítico subiu 72 posições por associação com o item 6676 e a runa 8005. Uma de efeitos ao contato caiu 74, associada aos itens 6333 e 3161. Os deslocamentos são relativos à comparação offline e não expõem avaliações individuais.

O feed sem pick teve 0,806 contra 0,781 do atual, mas P4 caiu de 1 para 0,8. A comparação de múltiplas variantes no mesmo teste aumenta o risco de escolher por acaso. A melhor próxima hipótese é confirmar essa ablação em dados novos. Nenhuma promoção automática. Os intervalos amplos, a sessão única e o viés de seleção impedem alegar superioridade generalizável.

## Próxima coleta

A [proposta de piloto](PROPOSTA-PILOTO.md) descreve a etapa inicial em aberto, com 30 famílias antes da rodada de 150.

Sortear 25 famílias inéditas de cada grupo, sem reposição, com seed registrada. Separar primeiro estrangeiras com região confirmada, depois META, pequenas variantes com D até 0,25, raras convencionais com D até 0,5 e uso até 1%, populares exóticas com D acima de 0,5 e uso ≥10%, e experimentais restantes. Exigir denominador compatível para uso. Se faltar cobertura, deixar vagas abertas. Embaralhar os 150 candidatos e mostrar kit, rota, itens e runas com nomes neutros, ocultando autor, fonte, score e posição. Registrar exposição, versão, ordem e interesse, permitindo pular. Revelar a fonte após a avaliação. Coletar diversão apenas depois de jogar. Congelar as hipóteses antes dessa rodada.

Validação local com 14 testes, Chrome em 390 e 1280 px e cliente MCP stdio. A interface segue a direção de frontend-design da biblioteca, com botões inteiros em menta e estrelas douradas pós-jogo. O Muse ao vivo continua pendente.

## Raridade por ambiente competitivo

Amostra dirigida do export 16.24.1. O denominador implícito é partidas da linha dividido pelo pick rate publicado, com efeito de arredondamento.

| Campeão e rota | Partidas da rota | Denominador implícito do núcleo | Denominador implícito de runas |
|---|---:|---:|---:|
| Aatrox Jungle | 269 | 151–152 | 254 |
| Ezreal ADC | 6.155 | 4.074–4.130 | Desconhecido |
| Gragas ADC | Desconhecido | 1 | Desconhecido |
| Rakan Top | Desconhecido | 2 | 4 |

Os denominadores divergem dentro de uma mesma combinação. A diferença é compatível com critérios distintos, como atingir o número de itens do núcleo, mas a regra exata não está confirmada. A hipótese de mistura entre elos ou entre ranqueadas e profissional continua aberta. O OP.GG anuncia filtros de servidor, elo e patch. O esquema observado de lol_get_champion_analysis aceita tier, game_mode e lang, sem servidor ou patch explícitos. O idioma PT-BR não confirma BR1. A planilha carece de filtros suficientes para separar os recortes retrospectivamente. Oracle’s Elixir cobre CBLOL, LCK, LEC e LPL, entre outras ligas. Serve para investigar campeão e rota após aferir cobertura. Frequência de família requer itens e runa observados na mesma partida.

Fontes consultadas. [OP.GG](https://help.op.gg/hc/en-us/articles/31089225669017-champion-tier-calculation-explained), [OP.GG MCP](https://github.com/opgginc/opgg-mcp), [Riot](https://developer.riotgames.com/docs/lol) e [Oracle’s Elixir](https://master.d36liwrx5rvjnc.amplifyapp.com/tools/downloads).

- Priorize servidor, fila e faixa do Heitor após confirmar o perfil. Conte campeão por oportunidades de seleção, rota por participações do campeão com posição conhecida, e família por participações elegíveis daquele campeão na rota. Fixe um marco de observação dos itens e publique sua cobertura.
- Registre cada taxa com patch, servidor ou liga, fila, elo, janela, definição do numerador, denominador e filtros efetivos. Deduplique partidas e participantes. Separe Challenger, GM/Master, Diamante/Esmeralda e demais elos em grupos disjuntos. Ranqueadas gerais agregam faixas. Profissional é contexto de comparação.
- Mostre a raridade por contexto. Use o limite superior de Wilson para a frequência no recorte do Heitor, com comparações laterais entre contextos. Dados ausentes ficam desconhecidos. Zero observado exige denominador elegível conhecido. Frequência e eficácia têm medidas próprias.
- Piloto com as quatro combinações da tabela, no contexto do Heitor e em um servidor de contraste. Confirme a qualidade da amostra antes de ampliar para outras faixas e ligas. Refaça a correlação dentro de campeão e rota em recortes comparáveis. Com volume suficiente, compare Wilson a um modelo beta-binomial que compartilhe informação entre recortes ranqueados compatíveis, com validação por patch. Até lá, mantenha o pick legado apenas como proxy no feed experimental e preserve a comparação sem pick.

## Calibração direta dos pesos

A planilha também serve para testar os pesos do ranking base. Neste teste, as notas de interesse indicam se a ordenação oferece ideias que o Heitor quer experimentar. O ranking continua com a mesma regra de ajuste da amostra. Como raridade da família, pico e efetividade carecem de medidas em todas as 371 avaliações, seus pesos não são identificáveis com esse histórico. Fixamos a contribuição neutra conjunta de 20,5 pontos e testamos quatro redistribuições entre os três sinais com variação.

| Diferença da META | Rota incomum | Campeão raro | NDCG@10 no desenvolvimento |
|---:|---:|---:|---:|
| 39,5% | 14,5% | 5% | 0,681 |
| **44,5%** | **9,5%** | **5%** | **0,690** |
| 34,5% | 19,5% | 5% | 0,672 |
| 42% | 14,5% | 2,5% | 0,657 |
| 39,5% | 17% | 2,5% | 0,653 |

A melhor redistribuição no desenvolvimento igualou o padrão nas 75 avaliações finais. NDCG@10 foi 0,781, NDCG@20 foi 0,689 e a fração de notas ≥4 no top 10 foi 100%. A janela final já havia sido usada na comparação dos feeds. Esta análise complementar fornece uma hipótese para confirmação em amostra nova. O piloto cego deve incluir a redistribuição vencedora em uma comparação própria com o ranking base sob os mesmos filtros. Para calibrar os três pesos sem medidas, a próxima coleta precisa registrar frequências com denominadores compatíveis, eficácia contextual e evidência do pico.
