# Próximos testes do Gabinete da Meta

**Status · proposta em aberto.** O piloto ainda não foi executado. O objetivo é descobrir qual ordenação encontra mais builds inéditas que o Heitor quer experimentar e quais dessas builds ele se diverte jogando.

## 1. Confirmar o contexto e auditar as fontes

- [ ] Confirmar servidor, fila, faixa de elo e patch em que o Heitor joga.
- [ ] Usar Aatrox Jungle, Ezreal ADC, Gragas ADC e Rakan Top como amostra de auditoria. Registrar partidas elegíveis, quantas tinham a família, a regra para reconhecer itens e runa e a cobertura da fonte.
- [ ] Repetir em um servidor de contraste se houver denominadores compatíveis. Expandir para outros elos e ligas profissionais após validar a primeira coleta. Manter lacunas como desconhecidas.

## 2. Comparar duas listas às cegas

| Grupo | Sugestões |
|---|---:|
| Ranking atual | 15 famílias inéditas |
| Feed sem popularidade | 15 famílias inéditas |

- [ ] Congelar catálogo, patch, perfil, parâmetros, filtros e semente antes de mostrar a primeira build.
- [ ] Usar os mesmos critérios de elegibilidade nos dois grupos. Deduplicar famílias e registrar sobreposição. Se uma família aparecer nos dois topos, guardar o cruzamento e substituí-la pela próxima exclusiva daquele grupo. O piloto mede as sugestões que diferenciam os modelos nesse caso.
- [ ] Intercalar os grupos em ordem aleatória. Mostrar campeão, rota, itens, runas e mecânica com a mesma apresentação. Ocultar fonte, modelo, posição e pontuação. Manter o mapeamento do grupo em arquivo privado até fechar as notas.
- [ ] Registrar cada exposição, ordem, versão e a resposta de interesse de 0 a 5. Permitir pular e registrar o número de respostas por grupo. Para as partidas jogadas, pedir separadamente a nota opcional de diversão pós-jogo.

## 3. Fechar os critérios antes de abrir as notas

- **Métrica principal.** Fração de notas 4 ou 5 entre as builds avaliadas de cada grupo. Reportar também o total de exposições, respostas, pulos e notas máximas.
- **Variedade.** Contar conceitos, rotas e campeões distintos entre as sugestões e entre as que receberam 4 ou 5.
- **Diversão pós-jogo.** Reportar quantas builds foram jogadas e avaliadas e a distribuição das notas. A escolha do que jogar restringe a interpretação desse resultado.
- **Decisão.** Usar as 30 sugestões para validar a coleta e identificar problemas de cobertura ou comparação. Congelar o protocolo antes de ampliar para a rodada de 150 avaliações em seis grupos. Resultado inconclusivo mantém o ranking atual como padrão.

O teste histórico e os detalhes do desenho de 150 avaliações estão no [relatório do experimento](EXPERIMENTO.md). Os pesos, fórmulas e formas de usar cada modelo estão no [guia do algoritmo](ALGORITMO.md).

- [ ] Em uma comparação de pesos separada, testar a hipótese de 44,5% para diferença da META e 9,5% para rota incomum contra os pesos atuais. [Resultados históricos da calibração](EXPERIMENTO.md#calibração-direta-dos-pesos).
