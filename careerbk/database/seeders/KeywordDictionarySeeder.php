<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class KeywordDictionarySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $dictionaries = [
            // Tech - Languages
            ['keyword' => 'javascript', 'synonyms' => ['js', 'ecmascript']],
            ['keyword' => 'python', 'synonyms' => ['py']],
            ['keyword' => 'c#', 'synonyms' => ['csharp', 'c sharp', 'c-sharp']],
            ['keyword' => 'go', 'synonyms' => ['golang']],
            ['keyword' => 'typescript', 'synonyms' => ['ts']],
            ['keyword' => 'ruby', 'synonyms' => ['rb']],
            ['keyword' => 'html', 'synonyms' => ['html5']],
            ['keyword' => 'css', 'synonyms' => ['css3', 'cascading style sheets']],
            
            // Tech - Databases & Cloud
            ['keyword' => 'postgresql', 'synonyms' => ['postgres', 'pgsql']],
            ['keyword' => 'mongodb', 'synonyms' => ['mongo']],
            ['keyword' => 'sql server', 'synonyms' => ['mssql', 'microsoft sql server']],
            ['keyword' => 'amazon web services', 'synonyms' => ['aws']],
            ['keyword' => 'google cloud platform', 'synonyms' => ['gcp', 'google cloud']],
            ['keyword' => 'microsoft azure', 'synonyms' => ['azure']],
            
            // Tech - Frameworks & Tools
            ['keyword' => 'react.js', 'synonyms' => ['react', 'reactjs']],
            ['keyword' => 'angular', 'synonyms' => ['angularjs']],
            ['keyword' => 'vue.js', 'synonyms' => ['vue', 'vuejs']],
            ['keyword' => 'spring boot', 'synonyms' => ['spring']],
            ['keyword' => 'ruby on rails', 'synonyms' => ['rails', 'ror']],
            ['keyword' => 'node.js', 'synonyms' => ['node', 'nodejs']],
            ['keyword' => 'next.js', 'synonyms' => ['nextjs']],
            ['keyword' => 'nest.js', 'synonyms' => ['nestjs']],
            ['keyword' => 'kubernetes', 'synonyms' => ['k8s']],
            ['keyword' => 'github actions', 'synonyms' => ['gha']],
            ['keyword' => 'gitlab ci', 'synonyms' => ['gitlab']],
            
            // Tech - Concepts
            ['keyword' => 'continuous integration', 'synonyms' => ['ci', 'ci/cd', 'cicd']],
            ['keyword' => 'continuous deployment', 'synonyms' => ['cd']],
            ['keyword' => 'machine learning', 'synonyms' => ['ml']],
            ['keyword' => 'artificial intelligence', 'synonyms' => ['ai']],
            ['keyword' => 'natural language processing', 'synonyms' => ['nlp']],
            ['keyword' => 'object oriented programming', 'synonyms' => ['oop']],
            ['keyword' => 'representational state transfer', 'synonyms' => ['rest', 'restful', 'rest api']],
            ['keyword' => 'full stack', 'synonyms' => ['fullstack', 'full-stack']],
            ['keyword' => 'front end', 'synonyms' => ['frontend', 'front-end']],
            ['keyword' => 'back end', 'synonyms' => ['backend', 'back-end']],
            
            // Marketing & Sales
            ['keyword' => 'business to business', 'synonyms' => ['b2b']],
            ['keyword' => 'business to consumer', 'synonyms' => ['b2c']],
            ['keyword' => 'search engine marketing', 'synonyms' => ['sem']],
            ['keyword' => 'search engine optimization', 'synonyms' => ['seo']],
            ['keyword' => 'pay per click', 'synonyms' => ['ppc']],
            ['keyword' => 'key performance indicator', 'synonyms' => ['kpi', 'kpis']],
            ['keyword' => 'return on investment', 'synonyms' => ['roi']],
            ['keyword' => 'public relations', 'synonyms' => ['pr']],
            ['keyword' => 'customer relationship management', 'synonyms' => ['crm']],
            ['keyword' => 'point of sale', 'synonyms' => ['pos']],
            
            // Finance & Accounting
            ['keyword' => 'chief financial officer', 'synonyms' => ['cfo']],
            ['keyword' => 'certified public accountant', 'synonyms' => ['cpa']],
            ['keyword' => 'profit and loss', 'synonyms' => ['p&l', 'pnl']],
            ['keyword' => 'accounts payable', 'synonyms' => ['ap']],
            ['keyword' => 'accounts receivable', 'synonyms' => ['ar']],
            ['keyword' => 'return on equity', 'synonyms' => ['roe']],
            ['keyword' => 'generally accepted accounting principles', 'synonyms' => ['gaap']],
            ['keyword' => 'mergers and acquisitions', 'synonyms' => ['m&a', 'm and a']],
            
            // Healthcare & Medical
            ['keyword' => 'registered nurse', 'synonyms' => ['rn']],
            ['keyword' => 'electronic health record', 'synonyms' => ['ehr', 'ehrs']],
            ['keyword' => 'electronic medical record', 'synonyms' => ['emr', 'emrs']],
            ['keyword' => 'intensive care unit', 'synonyms' => ['icu']],
            ['keyword' => 'emergency room', 'synonyms' => ['er']],
            ['keyword' => 'cardiopulmonary resuscitation', 'synonyms' => ['cpr']],
            ['keyword' => 'basic life support', 'synonyms' => ['bls']],
            ['keyword' => 'advanced cardiovascular life support', 'synonyms' => ['acls']],
            ['keyword' => 'licensed practical nurse', 'synonyms' => ['lpn']],
            
            // Management & Operations
            ['keyword' => 'human resources', 'synonyms' => ['hr']],
            ['keyword' => 'chief executive officer', 'synonyms' => ['ceo']],
            ['keyword' => 'chief operating officer', 'synonyms' => ['coo']],
            ['keyword' => 'chief technology officer', 'synonyms' => ['cto']],
            ['keyword' => 'project management professional', 'synonyms' => ['pmp']],
            ['keyword' => 'standard operating procedure', 'synonyms' => ['sop', 'sops']],
            ['keyword' => 'supply chain management', 'synonyms' => ['scm']],
            ['keyword' => 'enterprise resource planning', 'synonyms' => ['erp']],
            ['keyword' => 'quality assurance', 'synonyms' => ['qa']],
            ['keyword' => 'research and development', 'synonyms' => ['r&d', 'rnd']],
            
            // Design & Creative
            ['keyword' => 'user experience', 'synonyms' => ['ux', 'user-experience']],
            ['keyword' => 'user interface', 'synonyms' => ['ui', 'user-interface']],
            ['keyword' => 'adobe creative cloud', 'synonyms' => ['adobe cc']],
            // PHP Ecosystem
            ['keyword' => 'laravel', 'synonyms' => ['laravel framework']],
            ['keyword' => 'symfony', 'synonyms' => ['symfony framework']],
            ['keyword' => 'php', 'synonyms' => ['php8', 'php 8']],
            ['keyword' => 'composer', 'synonyms' => ['php composer']],

            // Java Ecosystem
            ['keyword' => 'java', 'synonyms' => ['jdk', 'openjdk']],
            ['keyword' => 'hibernate', 'synonyms' => ['hibernate orm']],
            ['keyword' => 'jakarta ee', 'synonyms' => ['java ee', 'j2ee']],

            // .NET
            ['keyword' => '.net', 'synonyms' => ['dotnet', 'asp.net', 'aspnet']],
            ['keyword' => 'entity framework', 'synonyms' => ['ef core', 'entity framework core']],

            // Frontend
            ['keyword' => 'redux', 'synonyms' => ['redux toolkit', 'rtk']],
            ['keyword' => 'tailwind css', 'synonyms' => ['tailwind']],
            ['keyword' => 'bootstrap', 'synonyms' => ['bootstrap 5', 'bootstrap5']],
            ['keyword' => 'webpack', 'synonyms' => ['web pack']],
            ['keyword' => 'vite', 'synonyms' => ['vitejs']],
            ['keyword' => 'jquery', 'synonyms' => ['jquery.js']],

            ['keyword' => 'docker', 'synonyms' => ['docker containers']],
            ['keyword' => 'terraform', 'synonyms' => ['iac', 'infrastructure as code']],
            ['keyword' => 'ansible', 'synonyms' => ['ansible automation']],
            ['keyword' => 'jenkins', 'synonyms' => ['jenkins ci']],
            ['keyword' => 'prometheus', 'synonyms' => ['prometheus monitoring']],
            ['keyword' => 'grafana', 'synonyms' => ['grafana dashboards']],
            ['keyword' => 'nginx', 'synonyms' => ['nginx web server']],
            ['keyword' => 'linux', 'synonyms' => ['ubuntu', 'debian', 'centos', 'redhat']],

            ['keyword' => 'mysql', 'synonyms' => ['mysql database']],
            ['keyword' => 'redis', 'synonyms' => ['redis cache']],
            ['keyword' => 'elasticsearch', 'synonyms' => ['elastic search', 'elastic']],
            ['keyword' => 'sqlite', 'synonyms' => ['sqlite3']],
            ['keyword' => 'oracle database', 'synonyms' => ['oracle db', 'oracle']],

            ['keyword' => 'large language models', 'synonyms' => ['llm', 'llms']],
            ['keyword' => 'retrieval augmented generation', 'synonyms' => ['rag']],
            ['keyword' => 'generative ai', 'synonyms' => ['genai']],
            ['keyword' => 'computer vision', 'synonyms' => ['cv']],
            ['keyword' => 'deep learning', 'synonyms' => ['dl']],
            ['keyword' => 'tensorflow', 'synonyms' => ['tf']],
            ['keyword' => 'pytorch', 'synonyms' => ['torch']],
            ['keyword' => 'data science', 'synonyms' => ['data scientist']],
            ['keyword' => 'business intelligence', 'synonyms' => ['bi']],
            ['keyword' => 'extract transform load', 'synonyms' => ['etl']],

            ['keyword' => 'information security', 'synonyms' => ['infosec']],
            ['keyword' => 'penetration testing', 'synonyms' => ['pentesting', 'pentest']],
            ['keyword' => 'security operations center', 'synonyms' => ['soc']],
            ['keyword' => 'identity and access management', 'synonyms' => ['iam']],
            ['keyword' => 'web application firewall', 'synonyms' => ['waf']],
            ['keyword' => 'common vulnerabilities and exposures', 'synonyms' => ['cve']],
            ['keyword' => 'owasp', 'synonyms' => ['owasp top 10']],

            ['keyword' => 'scrum', 'synonyms' => ['scrum framework']],
            ['keyword' => 'agile', 'synonyms' => ['agile methodology']],
            ['keyword' => 'kanban', 'synonyms' => ['kanban board']],
            ['keyword' => 'product owner', 'synonyms' => ['po']],
            ['keyword' => 'minimum viable product', 'synonyms' => ['mvp']],
            ['keyword' => 'objectives and key results', 'synonyms' => ['okr', 'okrs']],

            ['keyword' => 'figma', 'synonyms' => ['figma design']],
            ['keyword' => 'adobe photoshop', 'synonyms' => ['photoshop', 'ps']],
            ['keyword' => 'adobe illustrator', 'synonyms' => ['illustrator', 'ai']],
            ['keyword' => 'wireframing', 'synonyms' => ['wireframes']],
            ['keyword' => 'design system', 'synonyms' => ['component library']],

            ['keyword' => 'aws certified solutions architect', 'synonyms' => ['aws solutions architect']],
            ['keyword' => 'certified kubernetes administrator', 'synonyms' => ['cka']],
            ['keyword' => 'certified information systems security professional', 'synonyms' => ['cissp']],
            ['keyword' => 'certified ethical hacker', 'synonyms' => ['ceh']],
            ['keyword' => 'aws certified developer', 'synonyms' => ['aws developer']],
            ['keyword' => 'scrum master', 'synonyms' => ['csm']],

            ['keyword' => 'remote work', 'synonyms' => ['work from home', 'wfh']],
            ['keyword' => 'distributed team', 'synonyms' => ['remote team']],
            ['keyword' => 'asynchronous communication', 'synonyms' => ['async communication']],
            ['keyword' => 'applicant tracking system', 'synonyms' => ['ats']],
            ['keyword' => 'talent acquisition', 'synonyms' => ['recruitment']],

// ===== Additional Dictionary Entries =====

// ---------- Languages & Frameworks ----------
['keyword' => 'kotlin', 'synonyms' => ['kt', 'kotlin lang']],
['keyword' => 'swift', 'synonyms' => ['swift programming', 'swift lang']],
['keyword' => 'rust', 'synonyms' => ['rust lang']],
['keyword' => 'r programming', 'synonyms' => ['r lang', 'r stats']],
['keyword' => 'dart', 'synonyms' => ['dart lang']],
['keyword' => 'flutter', 'synonyms' => ['flutter framework', 'flutter sdk']],
['keyword' => 'react native', 'synonyms' => ['react native framework']],
['keyword' => 'fastapi', 'synonyms' => ['fast api']],
['keyword' => 'django', 'synonyms' => ['django framework']],
['keyword' => 'flask', 'synonyms' => ['flask framework']],
['keyword' => 'express.js', 'synonyms' => ['express', 'expressjs']],
['keyword' => 'three.js', 'synonyms' => ['threejs']],
['keyword' => 'svelte', 'synonyms' => ['sveltejs', 'svelte framework']],
['keyword' => 'nuxt.js', 'synonyms' => ['nuxtjs']],
['keyword' => 'gatsby', 'synonyms' => ['gatsbyjs']],
['keyword' => 'electron', 'synonyms' => ['electronjs']],

// ---------- General Development Concepts ----------
['keyword' => 'application programming interface', 'synonyms' => ['api', 'web api']],
['keyword' => 'software development kit', 'synonyms' => ['sdk']],
['keyword' => 'integrated development environment', 'synonyms' => ['ide']],
['keyword' => 'command line interface', 'synonyms' => ['cli']],
['keyword' => 'graphical user interface', 'synonyms' => ['gui']],
['keyword' => 'software development life cycle', 'synonyms' => ['sdlc']],
['keyword' => 'test driven development', 'synonyms' => ['tdd']],
['keyword' => 'behavior driven development', 'synonyms' => ['bdd']],
['keyword' => 'domain driven design', 'synonyms' => ['ddd']],
['keyword' => 'command query responsibility segregation', 'synonyms' => ['cqrs']],
['keyword' => 'event driven architecture', 'synonyms' => ['eda']],
['keyword' => 'microservices architecture', 'synonyms' => ['microservices']],
['keyword' => 'serverless computing', 'synonyms' => ['serverless']],
['keyword' => 'devops', 'synonyms' => ['development operations', 'dev ops']],
['keyword' => 'ci/cd pipeline', 'synonyms' => ['cicd pipeline', 'ci cd pipeline']],
['keyword' => 'version control', 'synonyms' => ['source control', 'vcs']],
['keyword' => 'git', 'synonyms' => ['git version control']],
['keyword' => 'subversion', 'synonyms' => ['svn']],
['keyword' => 'javascript object notation', 'synonyms' => ['json']],
['keyword' => 'extensible markup language', 'synonyms' => ['xml']],
['keyword' => 'comma separated values', 'synonyms' => ['csv']],

// ---------- Cloud, Networking & Protocols ----------
['keyword' => 'software as a service', 'synonyms' => ['saas']],
['keyword' => 'platform as a service', 'synonyms' => ['paas']],
['keyword' => 'infrastructure as a service', 'synonyms' => ['iaas']],
['keyword' => 'function as a service', 'synonyms' => ['faas']],
['keyword' => 'content delivery network', 'synonyms' => ['cdn']],
['keyword' => 'domain name system', 'synonyms' => ['dns']],
['keyword' => 'aws lambda', 'synonyms' => ['lambda functions']],
['keyword' => 'graphql', 'synonyms' => ['gql']],
['keyword' => 'grpc', 'synonyms' => ['google remote procedure call']],
['keyword' => 'protocol buffers', 'synonyms' => ['protobuf']],
['keyword' => 'simple object access protocol', 'synonyms' => ['soap']],
['keyword' => 'rest assured', 'synonyms' => ['rest assured testing']],
['keyword' => 'message broker', 'synonyms' => ['rabbitmq', 'apache kafka']],
['keyword' => 'apache kafka', 'synonyms' => ['kafka']],
['keyword' => 'rabbitmq', 'synonyms' => ['rabbit mq']],

// ---------- Data & Business Intelligence ----------
['keyword' => 'data engineering', 'synonyms' => ['data engineer']],
['keyword' => 'big data', 'synonyms' => ['bigdata', 'hadoop', 'apache spark']],
['keyword' => 'apache spark', 'synonyms' => ['spark']],
['keyword' => 'hadoop', 'synonyms' => ['hdfs']],
['keyword' => 'nosql', 'synonyms' => ['not only sql']],
['keyword' => 'data warehouse', 'synonyms' => ['dwh']],
['keyword' => 'data lake', 'synonyms' => ['data lake architecture']],
['keyword' => 'elt', 'synonyms' => ['extract load transform']],
['keyword' => 'data governance', 'synonyms' => ['data stewardship']],
['keyword' => 'master data management', 'synonyms' => ['mdm']],
['keyword' => 'tableau', 'synonyms' => ['tableau software']],
['keyword' => 'power bi', 'synonyms' => ['powerbi']],
['keyword' => 'looker', 'synonyms' => ['google looker']],

// ---------- Security ----------
['keyword' => 'secure sockets layer', 'synonyms' => ['ssl']],
['keyword' => 'transport layer security', 'synonyms' => ['tls']],
['keyword' => 'oauth', 'synonyms' => ['oauth2']],
['keyword' => 'json web token', 'synonyms' => ['jwt']],
['keyword' => 'openid connect', 'synonyms' => ['oidc']],
['keyword' => 'security assertion markup language', 'synonyms' => ['saml']],
['keyword' => 'lightweight directory access protocol', 'synonyms' => ['ldap']],
['keyword' => 'active directory', 'synonyms' => ['ad']],
['keyword' => 'pci data security standard', 'synonyms' => ['pci dss', 'pci compliance']],
['keyword' => 'health insurance portability and accountability act', 'synonyms' => ['hipaa']],

// ---------- Project Management & Tools ----------
['keyword' => 'jira', 'synonyms' => ['jira software']],
['keyword' => 'confluence', 'synonyms' => ['confluence wiki']],
['keyword' => 'trello', 'synonyms' => ['trello board']],
['keyword' => 'asana', 'synonyms' => ['asana project management']],
['keyword' => 'product roadmap', 'synonyms' => ['roadmap']],
['keyword' => 'sprint', 'synonyms' => ['sprint cycle']],
['keyword' => 'daily standup', 'synonyms' => ['standup meeting']],
['keyword' => 'retrospective', 'synonyms' => ['retro']],
['keyword' => 'user story', 'synonyms' => ['user stories']],
['keyword' => 'epic', 'synonyms' => ['epics']],

// ---------- HR & Recruiting ----------
['keyword' => 'onboarding', 'synonyms' => ['employee onboarding']],
['keyword' => 'offboarding', 'synonyms' => ['employee offboarding']],
['keyword' => 'employee engagement', 'synonyms' => ['engagement']],
['keyword' => 'diversity equity and inclusion', 'synonyms' => ['dei', 'de&i']],
['keyword' => 'learning management system', 'synonyms' => ['lms']],

// ---------- Finance & Business ----------
['keyword' => 'initial public offering', 'synonyms' => ['ipo']],
['keyword' => 'venture capital', 'synonyms' => ['vc']],
['keyword' => 'private equity', 'synonyms' => ['pe']],
['keyword' => 'earnings before interest and taxes', 'synonyms' => ['ebit']],
['keyword' => 'earnings before interest taxes depreciation and amortization', 'synonyms' => ['ebitda']],
['keyword' => 'monthly recurring revenue', 'synonyms' => ['mrr']],
['keyword' => 'annual recurring revenue', 'synonyms' => ['arr']],
['keyword' => 'customer acquisition cost', 'synonyms' => ['cac']],
['keyword' => 'lifetime value', 'synonyms' => ['ltv']],
['keyword' => 'churn rate', 'synonyms' => ['churn']],
['keyword' => 'net promoter score', 'synonyms' => ['nps']],
['keyword' => 'chief marketing officer', 'synonyms' => ['cmo']],
['keyword' => 'chief revenue officer', 'synonyms' => ['cro']],

// ---------- Marketing & Sales ----------
['keyword' => 'content management system', 'synonyms' => ['cms']],
['keyword' => 'wordpress', 'synonyms' => ['wp']],
['keyword' => 'shopify', 'synonyms' => ['shopify platform']],
['keyword' => 'click through rate', 'synonyms' => ['ctr']],
['keyword' => 'conversion rate optimization', 'synonyms' => ['conversion optimization']],

// ---------- Design ----------
['keyword' => 'sketch', 'synonyms' => ['sketch app']],
['keyword' => 'adobe xd', 'synonyms' => ['xd']],
['keyword' => 'invision', 'synonyms' => ['invision studio']],
['keyword' => 'prototyping', 'synonyms' => ['prototype']],

// ---------- Healthcare ----------
['keyword' => 'certified nursing assistant', 'synonyms' => ['cna']],
['keyword' => 'certified medical assistant', 'synonyms' => ['cma']],
['keyword' => 'emergency medical technician', 'synonyms' => ['emt']],
['keyword' => 'patient care technician', 'synonyms' => ['pct']],
['keyword' => 'physical therapist', 'synonyms' => ['pt']],
['keyword' => 'occupational therapist', 'synonyms' => ['ot']],
['keyword' => 'chief medical officer', 'synonyms' => ['cmo']],

// ---------- Education ----------
['keyword' => 'massive open online course', 'synonyms' => ['mooc']],
['keyword' => 'science technology engineering and mathematics', 'synonyms' => ['stem']],
        ];

        foreach ($dictionaries as $data) {
            \App\Models\KeywordDictionary::updateOrCreate(
                ['keyword' => $data['keyword']],
                ['synonyms' => $data['synonyms']]
            );
        }
    }
}
