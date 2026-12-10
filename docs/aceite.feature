# language: pt
Funcionalidade: Sugestão de escala 5x2
  Para montar a nova escala da filial
  Como gerente de loja
  Quero que o sistema sugira as folgas e os almoços seguindo as regras do SPEC

  Contexto:
    Dado os parâmetros padrão do SPEC

  # R1
  Cenário: Cada pessoa folga domingo e mais 1 dia útil
    Dado uma filial com qualquer equipe válida
    Quando o sistema gera a escala
    Então cada pessoa trabalha exatamente 5 dias
    E folga no domingo e em exatamente 1 dia entre segunda e sexta

  # R2
  Cenário: Sábado ninguém folga
    Dado uma filial com qualquer equipe válida
    Quando o sistema gera a escala
    Então nenhuma pessoa tem folga no sábado

  # R5 + critério 1
  Esquema do Cenário: No máximo 1 folga por setor em cada dia
    Dado o setor Moda com <n> pessoas
    Quando o sistema gera a escala
    Então nenhum dia tem mais de <max> folgas na Moda
    Exemplos:
      | n | max |
      | 2 | 1   |
      | 3 | 1   |
      | 5 | 1   |
      | 6 | 2   |
      | 8 | 2   |

  # R14 (sexta)
  Cenário: Setor de 4 pessoas não usa a sexta
    Dado o setor Eletro com 4 pessoas
    Quando o sistema gera a escala
    Então as folgas do Eletro ficam em 4 dias diferentes de segunda a quinta
    E ninguém do Eletro folga na sexta

  Cenário: Setor de 5 pessoas usa a sexta em vez de juntar folgas
    Dado o setor Moda com 5 pessoas
    Quando o sistema gera a escala
    Então cada pessoa da Moda folga em um dia diferente de segunda a sexta

  Cenário: Setor de 6 pessoas nunca dobra folga na sexta
    Dado o setor Moda com 6 pessoas
    Quando o sistema gera a escala
    Então exatamente um dia de segunda a sexta tem 2 folgas na Moda
    E esse dia não é a sexta

  Cenário: A sexta nunca tem mais folgas que o dia mais tranquilo
    Dado uma filial com qualquer equipe válida
    Quando o sistema gera a escala
    Então em cada setor as folgas da sexta são no máximo o menor número de folgas dos outros dias em que se pode folgar

  # R13 (domingo aberto)
  Cenário: Semana com domingo aberto dá 2 folgas fora do sábado
    Dado uma filial com qualquer equipe válida
    E o gerente escolhe "Calcular com loja aberta no domingo" no resultado
    Quando o sistema gera a escala
    Então a grade tem a coluna domingo
    E cada pessoa trabalha exatamente 5 dias
    E cada pessoa folga exatamente 2 dias entre segunda, terça, quarta, quinta, sexta e domingo
    E ninguém folga no sábado

  Cenário: Domingo aberto respeita a cobertura dos setores
    Dado o setor Crediário com 2 pessoas
    E o gerente escolhe "Calcular com loja aberta no domingo" no resultado
    Quando o sistema gera a escala
    Então no domingo pelo menos 1 pessoa do Crediário trabalha
    E as folgas do Crediário ficam em 4 dias diferentes

  Cenário: Folga que saiu do domingo aparece destacada
    Dado o gerente escolhe "Calcular com loja aberta no domingo" no resultado
    Quando o sistema gera a escala
    Então a folga que foi do domingo para outro dia aparece como "Folga*"
    E a legenda explica o destaque

  Cenário: O padrão é a loja fechada no domingo
    Dado uma equipe válida preenchida
    Quando o gerente gera a escala
    Então o resultado mostra a "Semana normal"
    E a opção "Calcular com loja aberta no domingo" aparece no resultado

  Cenário: Alternar entre as duas escalas sem preencher de novo
    Dado uma escala gerada na "Semana normal"
    Quando o gerente escolhe "Calcular com loja aberta no domingo"
    E depois volta para "Semana normal"
    Então nenhum campo da equipe precisa ser preenchido de novo
    E a escala da "Semana normal" é igual à primeira

  Cenário: Domingo aberto mantém a folga de sempre
    Dado uma escala da "Semana normal" já calculada
    Quando o gerente escolhe "Calcular com loja aberta no domingo"
    Então cada pessoa mantém a folga habitual de segunda a sexta sempre que possível
    E só a segunda folga muda de dia

  # R15
  Cenário: Domingo aberto mostra o aviso dos 3 domingos
    Dado o gerente escolhe "Calcular com loja aberta no domingo" no resultado
    Então aparece o aviso "Confira se cada pessoa folgou em pelo menos um domingo nas últimas 3 semanas."

  Cenário: Imagem e texto identificam a semana com domingo
    Dado o gerente escolhe "Calcular com loja aberta no domingo" no resultado
    Quando ele baixa a imagem e copia o texto para WhatsApp
    Então a imagem, o nome do arquivo e o texto trazem "Semana com domingo aberto"

  # R6
  Cenário: Gerentes não folgam no mesmo dia
    Dado a Gerência com gerente e gerente administrativo
    Quando o sistema gera a escala
    Então a folga do gerente é diferente da folga do gerente administrativo

  # R11
  Cenário: Gerência com 1 pessoa gera aviso
    Dado a Gerência só com o gerente
    Quando o sistema gera a escala
    Então a escala é gerada
    E aparece o aviso "Gerente de folga" no dia da folga do gerente

  # R7 + R8
  Cenário: Padrão de 3 blocos de almoço fixos
    Dado o limite de saída para o almoço às 14:12
    Quando o sistema gera a escala
    Então os blocos de almoço são 11h00–12h36, 12h36–14h12 e 14h12–15h48
    E cada pessoa tem o mesmo bloco de almoço em todos os dias

  Cenário: Limite às 14h00 deixa só 2 blocos (parâmetro)
    Dado o limite de saída para o almoço às 14:00
    Quando o sistema gera a escala
    Então os únicos blocos de almoço são 11h00–12h36 e 12h36–14h12

  # R9
  Cenário: Nenhum trecho de trabalho passa de 6 horas
    Dado uma filial com qualquer equipe válida
    Quando o sistema gera a escala
    Então nenhuma pessoa trabalha mais de 6h seguidas sem intervalo

  # R10 + R12
  Cenário: Setor com 1 pessoa no dia fica descoberto no almoço com aviso
    Dado o setor Crediário com 2 pessoas
    E uma delas de folga na quarta
    Quando o sistema gera a escala
    Então na quarta o Crediário fica sem ninguém durante o almoço de quem trabalha
    E aparece um aviso com o setor, o dia e o horário

  Cenário: Setor de 3 pessoas com 2 blocos gera aviso
    Dado o limite de saída para o almoço às 14:00
    E o setor Moda com 3 pessoas
    Quando o sistema gera a escala
    Então em pelo menos um dia a Moda fica sem ninguém durante um bloco de almoço
    E esse dia aparece nos avisos

  Cenário: Setor de 3 pessoas com 3 blocos não fica descoberto
    Dado o limite de saída para o almoço às 14:12
    E o setor Moda com 3 pessoas
    Quando o sistema gera a escala
    Então em todo horário de todos os dias há pelo menos 1 pessoa da Moda na loja

  Cenário: Cobertura mínima no almoço com 2 ou mais pessoas no dia
    Dado o setor Moda com 4 pessoas
    Quando o sistema gera a escala
    Então em todo horário de todos os dias há pelo menos 1 pessoa da Moda na loja

  # Determinismo
  Cenário: Mesma entrada, mesma escala
    Dado a mesma equipe e os mesmos parâmetros
    Quando o sistema gera a escala duas vezes
    Então as duas escalas são idênticas

  # Validação do formulário
  Esquema do Cenário: Equipe inválida impede gerar
    Dado <situacao>
    Quando o gerente tenta gerar a escala
    Então a escala não é gerada
    E aparece a mensagem "<mensagem>"
    Exemplos:
      | situacao                         | mensagem                                    |
      | o Crediário com 1 pessoa         | Informe pelo menos 2 pessoas no Crediário.  |
      | a Moda com 9 pessoas             | Informe no máximo 8 pessoas na Moda.        |
      | um nome vazio no Eletro          | Preencha o nome ou remova a linha.          |
      | dois nomes iguais na filial      | Há nomes repetidos. Diferencie-os.          |
      | sem gerente                      | Informe o gerente.                          |

  # Parâmetros (homologação)
  Cenário: Parâmetro inválido não é aplicado
    Dado o painel de parâmetros em homologação
    Quando o intervalo de almoço é alterado para 2h00
    Então o sistema não aplica os parâmetros
    E informa que jornada mais intervalo passa do horário da loja aberta

  Cenário: Parâmetros viajam no link
    Dado parâmetros alterados no painel
    Quando o link é copiado e aberto em outro navegador
    Então a escala é gerada com os mesmos parâmetros
    E o rodapé da imagem mostra o mesmo código de parâmetros

  Cenário: Produção não tem painel de parâmetros
    Dado o build de produção
    Quando a página é aberta com "?p=" na URL
    Então o painel de parâmetros não existe
    E os parâmetros padrão são usados

  # Saídas
  Cenário: Imagem com largura fixa
    Dado uma escala gerada no celular
    Quando o gerente baixa a imagem
    Então a imagem tem 1080 px de largura
    E mostra filial, data de geração e código dos parâmetros
