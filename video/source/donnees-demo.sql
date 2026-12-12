-- Base LOCALE uniquement : commandes de démonstration, entre 10h05 et 11h41 (heure de Dakar = UTC).
delete from commandes where date = (now() at time zone 'Africa/Dakar')::date;
insert into commandes (date, nom, commande, created_at, jeton)
select (now() at time zone 'Africa/Dakar')::date, n, c, ((now() at time zone 'Africa/Dakar')::date + h::time) at time zone 'UTC', j
from (values
  ('Moussa Ndiaye',      'Yassa poulet' || chr(10) || 'Bissap',                 '10:05', null),
  ('Fatou Sarr',         'thiep poulet',                                        '10:12', null),
  ('Mamadou Ba',         'Mafé bœuf',                                           '10:20', null),
  ('Aminata Fall',       '2 yassa poulet',                                      '10:26', null),
  ('Cheikh Sy',          'Thiéboudienne poulet' || chr(10) || 'Jus de bouye',   '10:31', null),
  ('Ndèye Coumba Gaye',  'Salade composée',                                     '10:38', null),
  ('Ousmane Diallo',     'ceeb jen',                                            '10:44', null),
  ('Mariama Bâ',         'Yassa poisson',                                       '10:52', null),
  ('Pape Malick Ndour',  'Dibi agneau' || chr(10) || 'Oignons',                 '10:58', null),
  ('Khady Mbaye',        'Thiéboudienne poulet',                                '11:03', null),
  ('Babacar Seck',       'mafe nak',                                            '11:11', null),
  ('Seynabou Cissé',     'Thiéboudienne poisson' || chr(10) || 'Eau',           '11:19', null),
  ('Aliou Faye',         'Thiéboudienne poulet' || chr(10) || 'Bissap',         '11:27', null),
  ('Rokhaya Diouf',      'Yassa poulet',                                        '11:35', null),
  ('Awa Diop',           'Thiéboudienne poulet' || chr(10) || 'Bissap',         '11:41', 'jeton-demo-awa-0001')
) as t(n, c, h, j);
select id, nom, to_char(created_at at time zone 'UTC','HH24:MI') from commandes where date = (now() at time zone 'Africa/Dakar')::date order by created_at;
