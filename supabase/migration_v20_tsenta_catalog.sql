-- Tsenta jobs catalog as an internship source (Auto Apply listings)
alter table job_sources drop constraint if exists job_sources_ats_check;
alter table job_sources add constraint job_sources_ats_check
  check (ats in ('greenhouse', 'lever', 'ashby', 'fantastic', 'tsenta'));