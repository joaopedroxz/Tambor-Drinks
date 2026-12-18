import { useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, Bell, Boxes,
  CalendarDays, ChevronDown, CircleDollarSign, ClipboardList, CreditCard,
  LayoutDashboard, Menu, Package, Plus, Search, Settings, ShoppingBag,
  ShoppingCart, Truck, Users, X, Zap
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";
import { isSupabaseConfigured } from "./lib/supabase";

type Page = "Visão geral" | "Vendas" | "Estoque" | "Produtos" | "Financeiro" | "Relatórios" | "Fornecedores" | "Equipe" | "Configurações";

const nav: { label: Page; icon: typeof LayoutDashboard; section: string }[] = [
  { label: "Visão geral", icon: LayoutDashboard, section: "MENU PRINCIPAL" },
  { label: "Vendas", icon: ShoppingCart, section: "MENU PRINCIPAL" },
  { label: "Estoque", icon: Boxes, section: "MENU PRINCIPAL" },
  { label: "Produtos", icon: Package, section: "GESTÃO" },
  { label: "Financeiro", icon: CircleDollarSign, section: "GESTÃO" },
  { label: "Relatórios", icon: BarChart3, section: "GESTÃO" },
  { label: "Fornecedores", icon: Truck, section: "GESTÃO" },
  { label: "Equipe", icon: Users, section: "SISTEMA" },
  { label: "Configurações", icon: Settings, section: "SISTEMA" },
];

const salesData = [
  { day: "Seg", value: 420 }, { day: "Ter", value: 610 },
  { day: "Qua", value: 530 }, { day: "Qui", value: 790 },
  { day: "Sex", value: 680 }, { day: "Sáb", value: 1120 },
  { day: "Dom", value: 930 },
];

const transactions = [
  { name: "Venda #00248", detail: "Hoje, 10:42 · Pix", value: "+ R$ 186,00", status: "Concluída", type: "in" },
  { name: "Compra de bebidas", detail: "Hoje, 09:18 · Fornecedor", value: "− R$ 420,00", status: "Registrada", type: "out" },
  { name: "Venda #00247", detail: "Hoje, 08:56 · Dinheiro", value: "+ R$ 92,50", status: "Concluída", type: "in" },
  { name: "Gelo e descartáveis", detail: "Ontem, 18:30 · Pix", value: "− R$ 78,00", status: "Registrada", type: "out" },
];

const products = [
  { name: "Cerveja lata 350ml", category: "Cervejas", stock: "48 un.", level: "ok" },
  { name: "Energético Baly", category: "Energéticos", stock: "8 un.", level: "low" },
  { name: "Água com gás 500ml", category: "Águas", stock: "32 un.", level: "ok" },
  { name: "Vodka 1L", category: "Destilados", stock: "3 un.", level: "critical" },
];

const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function App() {
  const [page, setPage] = useState<Page>("Visão geral");
  const [mobileOpen, setMobileOpen] = useState(false);

  const changePage = (next: Page) => { setPage(next); setMobileOpen(false); };

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-scrim" aria-label="Fechar menu" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Zap size={21} fill="currentColor" /></div>
          <div><strong>tambor<span>.</span></strong><small>DRINKS · GESTÃO</small></div>
          <button className="icon-btn close-menu" onClick={() => setMobileOpen(false)} aria-label="Fechar menu"><X size={18}/></button>
        </div>
        <div className="business-switch">
          <div className="business-avatar">TD</div>
          <div className="business-name"><strong>Tambor Drinks</strong><small>Unidade principal</small></div>
          <ChevronDown size={16} className="muted"/>
        </div>
        <nav className="navigation">
          {["MENU PRINCIPAL", "GESTÃO", "SISTEMA"].map(section => (
            <div className="nav-section" key={section}>
              <p>{section}</p>
              {nav.filter(item => item.section === section).map(item => {
                const Icon = item.icon;
                return <button key={item.label} className={`nav-item ${page === item.label ? "active" : ""}`} onClick={() => changePage(item.label)}>
                  <Icon size={18}/><span>{item.label}</span>
                  {item.label === "Estoque" && <i className="nav-dot"/>}
                </button>;
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><Activity size={17}/></div><strong>Precisa de ajuda?</strong><p>Consulte o guia de utilização do sistema.</p><button onClick={() => alert("O guia será disponibilizado nas próximas etapas.")}>Acessar guia <span>→</span></button></div>
          <div className="user-profile"><div className="user-avatar">JP</div><div><strong>Administrador</strong><small>Administrador</small></div><button className="icon-btn" aria-label="Opções do usuário"><Settings size={17}/></button></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn mobile-menu" onClick={() => setMobileOpen(true)} aria-label="Abrir menu"><Menu size={20}/></button>
            <div className="breadcrumb">Tambor Drinks <span>/</span> <strong>{page}</strong></div>
          </div>
          <div className="topbar-actions">
            <div className="connection"><span/> Ambiente de demonstração</div>
            <button className="icon-btn notification" aria-label="Notificações"><Bell size={19}/><i/></button>
            <div className="top-avatar">JP</div>
          </div>
        </header>

        <div className="content">
          {page === "Visão geral" ? <Dashboard onNavigate={changePage}/> : <ModulePlaceholder page={page} onBack={() => changePage("Visão geral")}/>}
          <footer>© 2026 Tambor Drinks · Sistema de Gestão <span>Versão 0.1.0 · Protótipo</span></footer>
        </div>
      </main>
    </div>
  );
}

function Dashboard({ onNavigate }: { onNavigate: (p: Page) => void }) {
  return <>
    <div className="page-heading">
      <div><div className="eyebrow"><span className="live-dot"/> PAINEL DE CONTROLE</div><h1>Visão geral</h1><p>Acompanhe o desempenho do seu negócio em um só lugar.</p></div>
      <button className="date-filter"><CalendarDays size={16}/> Últimos 7 dias <ChevronDown size={15}/></button>
    </div>
    <div className="notice"><div className="notice-icon"><Activity size={17}/></div><div><strong>Seu ambiente está pronto para configuração</strong><p>Os números abaixo são ilustrativos. Vamos conectar o banco de dados nas próximas etapas.</p></div><span className="demo-tag">DADOS DEMO</span></div>

    <section className="stats-grid">
      <StatCard title="Faturamento no período" value={money(4752.5)} change="+12,8%" positive detail="vs. período anterior" icon={CircleDollarSign} accent="orange"/>
      <StatCard title="Vendas realizadas" value="86" change="+8,2%" positive detail="vs. período anterior" icon={ShoppingBag} accent="purple"/>
      <StatCard title="Ticket médio" value={money(55.26)} change="+3,4%" positive detail="vs. período anterior" icon={CreditCard} accent="blue"/>
      <StatCard title="Despesas registradas" value={money(1284)} change="+2,1%" positive={false} detail="vs. período anterior" icon={ArrowDownRight} accent="rose"/>
    </section>

    <section className="dashboard-grid">
      <div className="panel sales-panel">
        <div className="panel-heading"><div><h2>Desempenho de vendas</h2><p>Movimentação nos últimos 7 dias</p></div><button className="subtle-btn" onClick={() => onNavigate("Relatórios")}>Ver relatório <ArrowUpRight size={14}/></button></div>
        <div className="chart-summary"><strong>{money(4752.5)}</strong><span><ArrowUpRight size={14}/> 12,8%</span><small>Faturamento total</small></div>
        <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={salesData} margin={{ top: 12, right: 4, left: -22, bottom: 0 }}><defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f28b35" stopOpacity={0.24}/><stop offset="95%" stopColor="#f28b35" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#292c34" strokeDasharray="4 5" vertical={false}/><XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#858995", fontSize: 11 }} dy={10}/><YAxis axisLine={false} tickLine={false} tick={{ fill: "#858995", fontSize: 11 }} tickFormatter={v => `R$${v}`} /><Tooltip contentStyle={{ background: "#1c1f26", border: "1px solid #343741", borderRadius: 10, color: "#fff" }} formatter={(v) => money(Number(v))}/><Area type="monotone" dataKey="value" stroke="#f28b35" strokeWidth={2.5} fill="url(#salesFill)" /></AreaChart></ResponsiveContainer></div>
      </div>
      <div className="panel stock-panel">
        <div className="panel-heading"><div><h2>Atenção no estoque</h2><p>Produtos que precisam de reposição</p></div><button className="icon-btn" onClick={() => onNavigate("Estoque")} aria-label="Ver estoque"><ArrowUpRight size={17}/></button></div>
        <div className="stock-alert"><div className="alert-number">02</div><div><strong>Produtos com estoque baixo</strong><p>Verifique os itens abaixo para evitar falta.</p></div></div>
        <div className="stock-list">{products.filter(p => p.level !== "ok").map(p => <div className="stock-row" key={p.name}><div className={`product-symbol ${p.level}`}><Package size={16}/></div><div className="product-info"><strong>{p.name}</strong><small>{p.category}</small></div><span className={`stock-quantity ${p.level}`}>{p.stock}</span></div>)}</div>
        <button className="full-link" onClick={() => onNavigate("Estoque")}>Acessar controle de estoque <ArrowUpRight size={15}/></button>
      </div>
    </section>

    <section className="panel transactions-panel">
      <div className="panel-heading"><div><h2>Movimentações recentes</h2><p>Últimas entradas e saídas registradas</p></div><button className="subtle-btn" onClick={() => onNavigate("Financeiro")}>Ver todas <ArrowUpRight size={14}/></button></div>
      <div className="table-scroll"><table><thead><tr><th>DESCRIÇÃO</th><th>DATA / DETALHE</th><th>STATUS</th><th className="align-right">VALOR</th></tr></thead><tbody>{transactions.map(t => <tr key={t.name}><td><div className="transaction-name"><span className={`transaction-icon ${t.type}`}>{t.type === "in" ? <ArrowDownRight size={16}/> : <ArrowUpRight size={16}/>}</span><strong>{t.name}</strong></div></td><td className="muted-cell">{t.detail}</td><td><span className="status-pill">{t.status}</span></td><td className={`align-right amount ${t.type}`}>{t.value}</td></tr>)}</tbody></table></div>
    </section>
    <div className="quick-actions"><div><strong>Acesso rápido</strong><small>Atalhos para tarefas frequentes</small></div><button onClick={() => onNavigate("Vendas")}><Plus size={16}/> Nova venda</button><button onClick={() => onNavigate("Produtos")}><Package size={16}/> Cadastrar produto</button><button onClick={() => onNavigate("Financeiro")}><ClipboardList size={16}/> Registrar despesa</button></div>
  </>;
}

function StatCard({ title, value, change, positive, detail, icon: Icon, accent }: any) {
  return <div className="stat-card"><div className="stat-top"><span>{title}</span><div className={`stat-icon ${accent}`}><Icon size={18}/></div></div><strong className="stat-value">{value}</strong><div className="stat-bottom"><span className={positive ? "positive" : "negative"}>{positive ? <ArrowUpRight size={13}/> : <ArrowDownRight size={13}/>} {change}</span><small>{detail}</small></div></div>;
}

function ModulePlaceholder({ page, onBack }: { page: Page; onBack: () => void }) {
  const descriptions: Record<Page, string> = {
    "Visão geral": "", "Vendas": "Registre vendas, acompanhe pedidos e consulte o histórico de transações.",
    "Estoque": "Acompanhe quantidades, entradas, saídas, perdas e alertas de reposição.",
    "Produtos": "Gerencie catálogo, categorias, preços de custo e preços de venda.",
    "Financeiro": "Controle receitas, despesas, fluxo de caixa e fechamento de caixa.",
    "Relatórios": "Analise o desempenho, a rentabilidade e os resultados do negócio.",
    "Fornecedores": "Organize fornecedores, contatos e histórico de compras.",
    "Equipe": "Gerencie os acessos e as permissões das pessoas que utilizam o sistema.",
    "Configurações": "Configure os dados do negócio e as preferências do sistema."
  };
  const Icon = nav.find(n => n.label === page)?.icon ?? LayoutDashboard;
  return <div className="module-empty"><div className="module-icon"><Icon size={27}/></div><div className="eyebrow">MÓDULO DO SISTEMA</div><h1>{page}</h1><p>{descriptions[page]}</p><div className="coming-card"><div><strong>Este módulo será implementado nas próximas etapas.</strong><small>A estrutura visual inicial está pronta. Vamos conectar as funcionalidades ao banco de dados de forma integrada.</small></div><span>EM BREVE</span></div><button className="primary-btn" onClick={onBack}>Voltar ao painel</button></div>;
}

export default App;
