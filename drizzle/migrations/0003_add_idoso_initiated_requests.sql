ALTER TABLE public.pedidos_escola
  ADD COLUMN idoso_id UUID REFERENCES public.idosos(id),
  ADD COLUMN origem TEXT NOT NULL DEFAULT 'escola';

ALTER TABLE public.pedidos_escola
  ADD CONSTRAINT pedidos_escola_origem_check CHECK (origem IN ('escola', 'idoso')),
  ADD CONSTRAINT pedidos_escola_origem_idoso_check CHECK (
    (origem = 'idoso' AND idoso_id IS NOT NULL)
    OR (origem = 'escola' AND idoso_id IS NULL)
  );

CREATE INDEX pedidos_escola_idoso_id_idx ON public.pedidos_escola(idoso_id);

COMMENT ON COLUMN public.pedidos_escola.idoso_id IS 'Idoso autor do pedido quando origem = idoso.';
COMMENT ON COLUMN public.pedidos_escola.origem IS 'Origem do pedido: escola ou idoso.';

CREATE POLICY "pedidos_insert_idoso"
ON public.pedidos_escola
FOR INSERT
TO authenticated
WITH CHECK (
  origem = 'idoso'
  AND idoso_id IS NOT NULL
  AND criado_por = auth.uid()
  AND EXISTS (
    SELECT 1
    FROM public.idosos i
    WHERE i.id = idoso_id
      AND (
        i.user_id = auth.uid()
        OR public.has_role(auth.uid(), 'profissional_cras')
      )
  )
);

CREATE OR REPLACE FUNCTION public.can_access_pedido(_pedido_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'coordenacao')
    OR EXISTS (
      SELECT 1
      FROM public.pedidos_escola p
      JOIN public.escola_usuarios eu ON eu.co_entidade = p.co_entidade
      WHERE p.id = _pedido_id
        AND eu.user_id = auth.uid()
        AND eu.ativo
    )
    OR EXISTS (
      SELECT 1
      FROM public.pedidos_escola p
      WHERE p.id = _pedido_id
        AND p.idoso_id IS NOT NULL
        AND public.can_access_idoso(p.idoso_id)
    );
$$;