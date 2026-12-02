CREATE POLICY "idosos_read_own_direct"
ON public.idosos
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "pedidos_read_creator_direct"
ON public.pedidos_escola
FOR SELECT
TO authenticated
USING (criado_por = auth.uid());