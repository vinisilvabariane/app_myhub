-- Importacao unica dos 19 lancamentos de Financeiro_Lancamentos.csv.
-- O upsert preserva os IDs do legado e tambem torna a migracao segura quando um
-- registro ja foi importado manualmente antes desta versao.
INSERT INTO `entries` (
  `id`, `type`, `description`, `category`, `value`, `start_date`, `recurring`,
  `end_date`, `notes`, `recurrence_frequency`, `weekdays`, `created_at`, `updated_at`
) VALUES
  ('74ba8d82-667e-4e15-bc26-2093ac978361', 'Receita', 'Salário', 'Proventos', 1500.00, '2026-08-30', 1, NULL, '', 'Mensal', '', '2026-08-04T08:26:26-03:00', '2026-08-04T08:45:55-03:00'),
  ('76f612ed-c8f9-48aa-bada-071df4955be4', 'Receita', 'Adiantamento do salário', 'Sem categoria', 1300.00, '2026-08-15', 1, NULL, '', 'Mensal', '', '2026-08-04T08:47:25-03:00', '2026-08-04T08:47:25-03:00'),
  ('a713edba-68a9-4136-a646-5ba7d02a0ffe', 'Despesa', 'Conta de Luz', 'Contas', 400.00, '2026-08-15', 1, NULL, '', 'Mensal', '', '2026-08-04T08:54:42-03:00', '2026-08-04T11:53:56-03:00'),
  ('1444daeb-14fc-4c57-9957-4cdac7eb2781', 'Despesa', 'Conta de Internet', 'Contas', 70.00, '2026-08-15', 1, NULL, '', 'Mensal', '', '2026-08-04T08:55:17-03:00', '2026-08-04T11:53:31-03:00'),
  ('d060e2ca-7a79-4478-b677-9797e726397c', 'Despesa', 'NuCel', 'Contas', 25.00, '2026-08-30', 1, NULL, '', 'Mensal', '', '2026-08-04T11:43:21-03:00', '2026-08-04T11:54:49-03:00'),
  ('c45fd149-fbd0-4514-8d93-1e9fd6dc855d', 'Despesa', 'Faculdade', 'Estudo', 682.66, '2026-08-30', 1, '2026-12-30', '', 'Mensal', '', '2026-08-04T11:46:02-03:00', '2026-08-04T11:54:22-03:00'),
  ('445e4d35-df2a-479f-a3a2-bb9fbf9c1bf9', 'Despesa', 'Sapatos Novos', 'Cartão', 78.73, '2026-08-30', 1, '2027-05-30', '', 'Mensal', '', '2026-08-04T11:48:35-03:00', '2026-08-04T11:48:35-03:00'),
  ('06a87aee-e52e-494f-bca0-0593b4f3e69f', 'Despesa', 'Roupas Novas', 'Cartão', 111.49, '2026-08-30', 1, '2027-05-30', '', 'Mensal', '', '2026-08-04T11:49:47-03:00', '2026-08-04T11:49:47-03:00'),
  ('b7a2cd64-dc81-4345-9bfa-2ca12fddaf3d', 'Despesa', 'Alura', 'Cartão', 146.40, '2026-08-30', 1, '2027-05-30', '', 'Mensal', '', '2026-08-04T11:51:19-03:00', '2026-08-04T11:52:02-03:00'),
  ('5c5bcde8-978a-4709-98b1-9519f3831d1e', 'Despesa', 'Uai Rango', 'Delivery', 144.75, '2026-08-30', 0, NULL, '', 'Mensal', '', '2026-08-04T12:01:23-03:00', '2026-08-04T12:01:23-03:00'),
  ('7984e2a6-1fa0-40af-984f-0a7c4079825a', 'Despesa', 'Steam', 'Cartão', 282.25, '2026-08-30', 0, NULL, '', 'Mensal', '', '2026-08-04T12:03:00-03:00', '2026-08-04T12:35:37-03:00'),
  ('4f5487e4-f62b-4eaf-a040-80f7b10ba968', 'Despesa', 'Uai Rango', 'Delivery', 55.50, '2026-08-30', 0, NULL, '', 'Mensal', '', '2026-08-04T12:03:44-03:00', '2026-08-04T12:03:44-03:00'),
  ('58898d6d-01c8-4ce7-89a4-b50ef98fb567', 'Despesa', 'Uber', 'Transporte', 22.00, '2026-08-30', 0, NULL, '', 'Mensal', '', '2026-08-04T12:04:37-03:00', '2026-08-04T12:05:32-03:00'),
  ('8b0fd818-8e1e-4032-9e79-3dfabe5de565', 'Despesa', 'Café', 'Delivery', 3.00, '2026-08-30', 0, NULL, '', 'Mensal', '', '2026-08-04T12:05:15-03:00', '2026-08-04T12:05:15-03:00'),
  ('4f32bada-7c92-4d07-ac65-940f0d4d5d8b', 'Despesa', 'Camisa time', 'Roupa', 165.12, '2026-08-30', 0, NULL, '', 'Mensal', '', '2026-08-04T12:06:22-03:00', '2026-08-04T12:21:15-03:00'),
  ('8a36a739-76e0-4817-8f8f-4159f2279609', 'Despesa', 'Mercadinho', 'Delivery', 26.98, '2026-08-30', 0, NULL, '', 'Mensal', '', '2026-08-04T12:22:25-03:00', '2026-08-04T12:22:25-03:00'),
  ('78562c98-8aaf-45ea-abe3-65eea6ada567', 'Despesa', 'Padaria', 'Delivery', 26.98, '2026-08-30', 0, NULL, '', 'Mensal', '', '2026-08-04T19:58:42-03:00', '2026-08-04T19:58:42-03:00'),
  ('8ec3079b-3740-4ff3-8b7a-ec29459d9876', 'Despesa', 'Café', 'Delivery', 3.00, '2026-08-30', 0, NULL, '', 'Mensal', '', '2026-08-06T07:31:55-03:00', '2026-08-06T07:31:55-03:00'),
  ('a19e8dfb-624e-4bbd-a2e0-84ff41d044a8', 'Despesa', 'RedBull/Pão de queijo', 'Delivery', 19.00, '2026-08-30', 0, NULL, '', 'Mensal', '', '2026-08-06T09:10:30-03:00', '2026-08-06T09:10:30-03:00')
ON CONFLICT(`id`) DO UPDATE SET
  `type` = excluded.`type`,
  `description` = excluded.`description`,
  `category` = excluded.`category`,
  `value` = excluded.`value`,
  `start_date` = excluded.`start_date`,
  `recurring` = excluded.`recurring`,
  `end_date` = excluded.`end_date`,
  `notes` = excluded.`notes`,
  `recurrence_frequency` = excluded.`recurrence_frequency`,
  `weekdays` = excluded.`weekdays`,
  `created_at` = excluded.`created_at`,
  `updated_at` = excluded.`updated_at`;
