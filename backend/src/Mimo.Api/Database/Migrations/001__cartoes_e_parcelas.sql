ALTER TABLE mimo.cartoes
    ADD COLUMN tipo_cartao text NOT NULL DEFAULT 'debito',
    ADD COLUMN dia_fechamento smallint,
    ADD COLUMN dia_vencimento smallint,
    ADD CONSTRAINT tipo_cartao_valido
        CHECK (tipo_cartao = ANY (ARRAY['credito'::text, 'debito'::text])),
    ADD CONSTRAINT configuracao_fatura_valida
        CHECK (
            (tipo_cartao = 'debito' AND dia_fechamento IS NULL AND dia_vencimento IS NULL)
            OR
            (tipo_cartao = 'credito'
                AND dia_fechamento BETWEEN 1 AND 28
                AND dia_vencimento BETWEEN 1 AND 28)
        );

CREATE TABLE mimo.compras_parceladas (
    id_perfil text NOT NULL,
    id text NOT NULL,
    id_cartao text NOT NULL,
    data_compra date NOT NULL,
    descricao text NOT NULL,
    valor_total_centavos integer NOT NULL,
    id_categoria text NOT NULL,
    tipo text NOT NULL DEFAULT 'saida',
    quantidade_parcelas smallint NOT NULL,
    criado_em timestamptz NOT NULL DEFAULT clock_timestamp(),
    CONSTRAINT compras_parceladas_pk PRIMARY KEY (id_perfil, id),
    CONSTRAINT compra_parcelada_id_valido CHECK (id ~ '^[a-zA-Z0-9_-]{1,80}$'),
    CONSTRAINT compra_parcelada_data_valida
        CHECK (data_compra BETWEEN DATE '1900-01-01' AND DATE '2199-12-31'),
    CONSTRAINT compra_parcelada_descricao_valida
        CHECK (length(descricao) BETWEEN 1 AND 60 AND mimo.normalizar_texto(descricao) <> ''),
    CONSTRAINT compra_parcelada_apenas_despesa CHECK (tipo = 'saida'),
    CONSTRAINT compra_parcelada_valores_validos
        CHECK (valor_total_centavos BETWEEN 2 AND 999999999
            AND quantidade_parcelas BETWEEN 2 AND 120
            AND quantidade_parcelas <= valor_total_centavos),
    CONSTRAINT compra_parcelada_perfil
        FOREIGN KEY (id_perfil) REFERENCES mimo.perfis(id) ON DELETE CASCADE,
    CONSTRAINT compra_parcelada_cartao
        FOREIGN KEY (id_perfil, id_cartao) REFERENCES mimo.cartoes(id_perfil, id),
    CONSTRAINT compra_parcelada_categoria
        FOREIGN KEY (id_categoria, tipo) REFERENCES mimo.categorias(id, tipo)
);

ALTER TABLE mimo.lancamentos
    ADD COLUMN data_vencimento_fatura date,
    ADD COLUMN id_compra_parcelada text,
    ADD COLUMN numero_parcela smallint,
    ADD COLUMN total_parcelas smallint,
    ADD CONSTRAINT dados_parcela_validos
        CHECK (
            (id_compra_parcelada IS NULL AND numero_parcela IS NULL AND total_parcelas IS NULL)
            OR
            (id_compra_parcelada IS NOT NULL
                AND numero_parcela IS NOT NULL
                AND total_parcelas IS NOT NULL
                AND data_vencimento_fatura IS NOT NULL
                AND numero_parcela BETWEEN 1 AND total_parcelas
                AND total_parcelas BETWEEN 2 AND 120
            )
        ),
    ADD CONSTRAINT parcela_da_compra
        FOREIGN KEY (id_perfil, id_compra_parcelada)
        REFERENCES mimo.compras_parceladas(id_perfil, id) ON DELETE CASCADE;

CREATE UNIQUE INDEX parcela_unica_por_compra
    ON mimo.lancamentos (id_perfil, id_compra_parcelada, numero_parcela)
    WHERE id_compra_parcelada IS NOT NULL;
CREATE INDEX lancamentos_por_vencimento_fatura
    ON mimo.lancamentos (id_perfil, id_cartao, data_vencimento_fatura)
    WHERE data_vencimento_fatura IS NOT NULL;
