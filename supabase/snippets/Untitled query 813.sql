select
  id,
  email,
  phone,
  email_confirmed_at,
  phone_confirmed_at,
  created_at
from auth.users
order by created_at desc;