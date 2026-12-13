# Como o Gabinete da Meta recomenda builds

O Gabinete ajuda o Heitor a descobrir builds que mudam a forma de jogar com um campeão. O ranking mede o quanto a build foge da META. As notas de interesse medem a vontade de experimentar. A diversão é avaliada depois da partida.

**Onde começar**

- [Como instalar e conectar o Muse](../MUSE.md)
- [Como reproduzir a auditoria e os resultados](EXPERIMENTO.md)
- [Proposta de testes em aberto](PROPOSTA-PILOTO.md)

## 1. Do catálogo ao ranking

O catálogo agrupa variantes pela combinação de campeão, rota, conceito, núcleo de itens sem ordem e runa principal. A versão avaliada inclui o patch. O ranking padrão exige uma build completa e uma diferença positiva frente à META comparável. O Laboratório dá acesso a ideias com evidência incompleta.

| Sinal | Peso | Como é calculado |
|---|---:|---|
| Diferença da META | 39,5% | Distância à variante META mais próxima do mesmo campeão e rota. Núcleo de itens por distância de Jaccard (40%), runa principal (25%) e conceito (35%). |
| Raridade da build | 30% | Frequência da família em partidas elegíveis. Usa o limite superior de Wilson e uma escala logarítmica. A referência combina Brasil (65%), outras regiões observadas (20%) e histórico (15%). |
| Raridade da rota | 14,5% | Um menos a proporção das partidas do campeão naquela posição. |
| Pico diferencial | 6% | Intensidade observada multiplicada pela diferença em relação ao pico da META comparável. |
| Raridade do campeão | 5% | Percentil invertido de popularidade estimada entre campeões. |
| Efetividade | 5% | Win rate encolhida em direção a uma referência contextual, com prior equivalente a 50 partidas. |

Os sinais vão de 0 a 1. Uma lacuna recebe 0,5 no cálculo e aparece como desconhecida. Os pesos somam 100%. O exemplo da revisão dá **83,825** com 85 de diferença, 90 de raridade, 80 de rota, 90 de pico, 60 de campeão e 65 de efetividade.

Quando a concentração por jogador é conhecida, o motor encolhe os sinais em direção a 0,5. Na ordenação, também desconta até 12 pontos por amostra abaixo da referência de 100 partidas e até 18 pela baixa diversidade de jogadores ou concentração acima de 20%. A decomposição distingue pontuação base e desconto. Um win rate alto em cinco partidas pode ter evidência fraca.

## 2. Dois tipos de nota

| Pergunta | Escala | Uso |
|---|---|---|
| Quanto essa build parece interessante e OFF-META? | Inteiros de 0 a 5 | Alimenta os modelos experimentais. Zero é válido. |
| Quanto você se divertiu jogando? | De 0,5 a 5 em passos de meia estrela | Alimenta o ajuste pessoal do modelo padrão. |

Site local e MCP usam o mesmo SQLite se apontarem para o mesmo perfil. Cada tipo de nota tem sua própria revisão. Edição e remoção gravam eventos. Repetir o mesmo evento é idempotente. O perfil pessoal fica fora do repositório.

## 3. Como as listas são montadas

| Opção | Como funciona |
|---|---|
| **Ranking objetivo** | Ordena pela pontuação base com ajuste de amostra. Mostra uma build por família. |
| **Descoberta padrão** | Aprende desvios em relação à base com regressão regularizada sobre as notas pós-jogo. O ajuste aumenta conforme mais famílias são avaliadas. Reduz a repetição e reserva uma posição a cada cinco para variedade. |
| **Afinidade mecânica** · experimental | Aprende associações de interesse com conceito, itens, runa e rota. Agrupa notas por família e encolhe as diferenças para a média quando há poucos exemplos. |
| **Feed do Heitor** · experimental | Combina afinidade (38%), raridade aproximada por pick rate (22%), novidade (12%), diversidade (10%), exploração (8%), completude (5%) e vitória ajustada (5%). Aplica desconto por repetição do campeão. |
| **Feed sem popularidade** · experimental | Usa o mesmo feed com o sinal de pick rate neutralizado. |

Os experimentos usam as notas de interesse e excluem famílias que o Heitor já avaliou. No site local, as opções ficam em **Me surpreenda**. No MCP, passe `current`, `mechanical`, `feed` ou `feedNoPick` em `recommend_builds.model`. O ranking objetivo tem precedência quando `objective` está ativo.

## 4. Decisão com os dados disponíveis

### Pesos ativos e proposta para o piloto

| Critério | Ranking padrão | Piloto · proposta |
|---|---:|---:|
| Diferença em relação à META | 39,5% | 44,5% |
| Raridade da build | 30% | 30% |
| Raridade da rota | 14,5% | 9,5% |
| Pico diferencial | 6% | 6% |
| Raridade geral do campeão | 5% | 5% |
| Efetividade | 5% | 5% |

A proposta transfere cinco pontos da raridade da rota para a diferença da META. As duas configurações empataram em NDCG@10 (0,781) nas 75 avaliações finais. A proposta aguarda o piloto. Os feeds experimentais já podem ser escolhidos e personalizam as recomendações com as notas de interesse. [Calibração dos pesos](EXPERIMENTO.md#calibração-direta-dos-pesos).


Das 371 avaliações, 75 ficaram reservadas para o teste temporal. O ranking atual marcou **0,781 em NDCG@10**. O feed sem popularidade chegou a **0,806**, com queda de **100% para 80%** na fração de notas de quatro ou cinco estrelas no top 10. O histórico cobre um perfil e candidatos já escolhidos para avaliação. A decisão foi manter o modelo atual como padrão e tornar as alternativas opcionais.

O próximo passo proposto é observar o interesse por famílias inéditas com a identidade da fonte e do modelo ocultas. [Plano do piloto e critérios de decisão](PROPOSTA-PILOTO.md).
