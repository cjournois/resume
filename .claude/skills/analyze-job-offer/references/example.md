<!--
Exemple illustratif. Société fictive, URL inexistante. Sert uniquement à fixer
le ton, la profondeur attendue et la façon dont les sections s'enchaînent.
Ne pas considérer comme une analyse réelle.
-->
---
url: https://careers.acme-industries.example/jobs/ai-solutions-architect
company: Acme Industries
role: Architecte Solutions IA
location: Lyon
remote: hybrid
salary: 80-105k EUR
status: analyzed
applied_date: null
---
# Architecte Solutions IA — équipes opérationnelles industrielles

## Vu par un senior du poste

### Missions

Le poste consiste à concevoir et déployer des solutions IA embarquées dans les flux opérationnels d'usines (qualité, maintenance, ordonnancement). Trois axes : architecture des plateformes LLM internes, intégration avec les systèmes industriels existants (MES, historiens), et accompagnement des équipes métier pour passer du POC à la production. Comparé à mon poste actuel, c'est très proche du travail mené chez les clients verrerie et pharma — connecter du legacy industriel à des couches modernes, en partie via OPC UA — avec un focus IA plus marqué et moins de full-stack.

### Compétences

**Acquises**

- Architecture de plateformes LLM avec mémoire long/court terme et MCP — section `IA et technologies émergentes` (mentionné explicitement dans mes réalisations Assist Evolution).
- Kubernetes, Docker, CI/CD — section `Plateforme et infrastructure`.
- OPC UA et intégration de systèmes industriels legacy — section `Intégration systèmes et IoT`.

**À renforcer**

- Vector stores au-delà de Qdrant : l'offre mentionne pgvector et OpenSearch, que je n'ai pas encore mis en production.
- Évaluation rigoureuse de modèles (eval frameworks, LLM-as-judge en production) — j'en ai fait, mais pas au niveau attendu pour un architecte IA d'équipe.

**À apprendre**

- Fine-tuning supervisé et préférentiel (LoRA, DPO) — non couvert dans mes projets actuels.
- MLOps GPU dédié (Triton, vLLM en cluster) — je travaille majoritairement avec Ollama en local, pas d'expérience cluster GPU.

### Comparaison à mon CV

Le profil colle au cœur de la cible que j'annonce dans le `summary` de mon CV : architecte de solutions IA pour des équipes opérationnelles, avec un ancrage industriel. La plateforme LLM industrialisée chez Assist Evolution est le point d'ancrage le plus convaincant — c'est exactement ce que l'offre demande. Le secteur industriel n'est pas un changement de domaine, c'est une continuité.

Côté lacunes, le CV met peu en avant les aspects évaluation et MLOps GPU avancé. Il faudra peut-être ajouter une bullet sur la métrique de qualité utilisée sur la plateforme actuelle, et expliciter le passage POC → production. Le scope d'équipe est cohérent : encadrement de 10 personnes chez Assist Evolution répond à l'attendu de l'offre.

### Verdict

`apply` — alignement technique et secteur très fort, lacunes raisonnables et adressables au CV sans réécriture.

## Vu par un RH senior

### Missions

Lecture RH : le poste demande un profil hybride architecte + delivery, capable de parler aux équipes métier autant qu'aux ingénieurs. La séniorité visée est claire (architecte, 6-10 ans), avec une dimension transversale. L'enveloppe salariale annoncée correspond à un senior confirmé sans être un staff.

### Compétences

**Acquises**

- Posture architecte (titre actuel et précédent).
- Encadrement d'équipe et lien client direct — visible dans les achievements.

**À renforcer**

- Le mot-clé "IA générative" / "GenAI" n'apparaît pas tel quel dans le CV alors qu'il sera le premier filtre ATS sur ce type d'offre. Mentions actuelles : "LLM", "LangChain", "MCP" — vrai mais moins lisible pour un RH non-technique.
- La trajectoire chez Assist Evolution est longue (Jan 2023 → aujourd'hui) mais les évolutions internes ne sont pas toutes mises en avant.

**À apprendre**

- Aucun signal manquant côté RH pur — le CV a tout ce qu'il faut, c'est surtout une question de lisibilité.

### Comparaison à mon CV

La trajectoire est cohérente et le titre actuel ("Architecte Technique") s'aligne directement sur le titre cible ("Architecte Solutions IA"). Le `summary` joue bien son rôle de pitch et pré-cadre la lecture. Le profil ne présente pas de red flags : pas de gap, pas de saut secteur brutal, scope d'équipe explicite.

Le seul vrai chantier est la lisibilité des mots-clés IA. Un recruteur scannant rapidement le CV verra "TypeScript", "Kubernetes", "DevOps" avant "LangChain" ou "Ollama". Pour ce poste, il faudrait remonter visuellement les compétences IA ou retoucher le titre du job actuel pour intégrer "IA" / "GenAI". La fourchette salariale annoncée correspond à un senior confirmé hors Paris, ce qui colle au positionnement Lyon de l'offre — il faudra confirmer côté candidat selon les attentes Rouen / remote.

### Verdict

`tailor heavily` — fond solide, mais le CV mérite une passe spécifique pour mettre les signaux IA au premier plan avant envoi.
