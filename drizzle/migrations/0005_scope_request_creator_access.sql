DROP POLICY "pedidos_read_creator_direct" ON public.pedidos_escola;

CREATE POLICY "pedidos_read_creator_direct"
ON public.pedidos_escola
FOR SELECT
TO authenticated
USING (
  criado_por = auth.uid()
  AND (
    EXISTS (
      SELECT 1
      FROM public.escola_usuarios eu
      WHERE eu.user_id = auth.uid()
        AND eu.co_entidade = pedidos_escola.co_entidade
        AND eu.ativo
    )
    OR (
      origem = 'idoso'
      AND (
        EXISTS (
          SELECT 1
          FROM public.idosos i
          WHERE i.id = idoso_id
            AND i.user_id = auth.uid()
        )
        OR public.has_role(auth.uid(), 'profissional_cras')
      )
    )
  )
);