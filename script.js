// =========================================================================
// 1. ESTRUTURA TEMPORAL MULTIDIMENSIONAL (DIAS x HORÁRIOS)
// =========================================================================
const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'];
const HORARIOS = [
    { label: '1º Horário', hora: '07:30 - 08:20' },
    { label: '2º Horário', hora: '08:20 - 09:10' },
    { label: '3º Horário', hora: '09:10 - 10:00' },
    { label: '4º Horário', hora: '10:20 - 11:10' },
    { label: '5º Horário', hora: '11:10 - 12:00' }
];

// Matriz 2D [diaIndex][horarioIndex] contendo arrays de alocações simultâneas
let matrizTemporal = criarMatrizVazia();

// Cadastros base
let turmas = ['Turma A (1º Ano)', 'Turma B (2º Ano)', 'Turma C (3º Ano)'];
let professores = ['Prof. Carlos Silva', 'Profa. Ana Oliveira', 'Prof. Roberto Santos', 'Profa. Maria Fernandes'];
let disciplinas = ['Matemática', 'Física', 'Química', 'História', 'Geografia', 'Português'];

// Controle de visualização e conflitos
let modoVisao = 'turma'; // 'turma' | 'professor' | 'geral'
let filtroAtual = turmas[0];
let primeiroConflitoCoords = null;

function criarMatrizVazia() {
    return Array.from({ length: DIAS.length }, () =>
        Array.from({ length: HORARIOS.length }, () => [])
    );
}

function gerarId() {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// =========================================================================
// 2. INICIALIZAÇÃO E SINCRONIZAÇÃO DE FORMULÁRIOS
// =========================================================================
window.addEventListener('DOMContentLoaded', () => {
    popularSelectsFixos();
    atualizarSelectsDinamicos();
    renderizarTudo();
});

function popularSelectsFixos() {
    const selDia = document.getElementById('select-dia');
    const selHorario = document.getElementById('select-horario');

    selDia.innerHTML = DIAS.map((d, idx) => `<option value="${idx}">${d}-feira</option>`).join('');
    selHorario.innerHTML = HORARIOS.map((h, idx) => `<option value="${idx}">${h.label} (${h.hora})</option>`).join('');
}

function atualizarSelectsDinamicos() {
    document.getElementById('select-turma').innerHTML =
        turmas.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');

    document.getElementById('select-professor').innerHTML =
        professores.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');

    document.getElementById('select-disciplina').innerHTML =
        disciplinas.map(d => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join('');

    atualizarFiltroVisao();
    renderizarListasEdicao();
}

function atualizarFiltroVisao() {
    const selFiltro = document.getElementById('filter-select');
    const lblFiltro = document.getElementById('filter-label');

    if (modoVisao === 'turma') {
        lblFiltro.textContent = 'Turma:';
        selFiltro.disabled = false;
        selFiltro.innerHTML = turmas.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
        if (!turmas.includes(filtroAtual)) filtroAtual = turmas[0] || '';
        selFiltro.value = filtroAtual;
    } else if (modoVisao === 'professor') {
        lblFiltro.textContent = 'Professor:';
        selFiltro.disabled = false;
        selFiltro.innerHTML = professores.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
        if (!professores.includes(filtroAtual)) filtroAtual = professores[0] || '';
        selFiltro.value = filtroAtual;
    } else {
        lblFiltro.textContent = 'Exibindo:';
        selFiltro.innerHTML = '<option value="TODAS">Todas as Turmas</option>';
        selFiltro.disabled = true;
    }
}

function mudarModoVisao(novoModo) {
    modoVisao = novoModo;
    document.getElementById('tab-turma').classList.toggle('active', novoModo === 'turma');
    document.getElementById('tab-professor').classList.toggle('active', novoModo === 'professor');
    document.getElementById('tab-geral').classList.toggle('active', novoModo === 'geral');
    atualizarFiltroVisao();
    renderizarTabela();
}

function atualizarFiltro(valor) {
    filtroAtual = valor;
    renderizarTabela();
}

// =========================================================================
// 3. INSERÇÃO NA MATRIZ E VALIDAÇÃO DE CHOQUES
// =========================================================================
function registrarAula(event) {
    event.preventDefault();

    const turma = document.getElementById('select-turma').value;
    const professor = document.getElementById('select-professor').value;
    const disciplina = document.getElementById('select-disciplina').value;
    const diaIdx = parseInt(document.getElementById('select-dia').value, 10);
    const horarioIdx = parseInt(document.getElementById('select-horario').value, 10);

    if (!turma || !professor || !disciplina || Number.isNaN(diaIdx) || Number.isNaN(horarioIdx)) {
        return;
    }

    const existentes = matrizTemporal[diaIdx][horarioIdx];
    const motivosConflito = [];

    existentes.forEach(aula => {
        if (aula.professor === professor) {
            motivosConflito.push(`O professor <strong>${escapeHtml(professor)}</strong> já está alocado na <strong>${escapeHtml(aula.turma)}</strong> (${escapeHtml(aula.disciplina)}).`);
        }
        if (aula.turma === turma) {
            motivosConflito.push(`A turma <strong>${escapeHtml(turma)}</strong> já possui aula de <strong>${escapeHtml(aula.disciplina)}</strong> com <strong>${escapeHtml(aula.professor)}</strong>.`);
        }
    });

    if (motivosConflito.length > 0) {
        const slotInfo = `${DIAS[diaIdx]}-feira, ${HORARIOS[horarioIdx].label} (${HORARIOS[horarioIdx].hora})`;
        document.getElementById('modal-conflito-texto').innerHTML = `
            <p style="margin-bottom: 12px;">Não é possível alocar duas aulas em choque no mesmo horário (<strong>${escapeHtml(slotInfo)}</strong>):</p>
            <ul style="padding-left: 20px; display: flex; flex-direction: column; gap: 8px;">
                ${motivosConflito.map(m => `<li>${m}</li>`).join('')}
            </ul>
        `;
        document.getElementById('modal-conflito').classList.add('open');
        return;
    }

    existentes.push({
        id: gerarId(),
        turma,
        professor,
        disciplina,
        diaIdx,
        horarioIdx
    });

    if (modoVisao === 'turma' && filtroAtual !== turma) {
        filtroAtual = turma;
        document.getElementById('filter-select').value = filtroAtual;
    } else if (modoVisao === 'professor' && filtroAtual !== professor) {
        filtroAtual = professor;
        document.getElementById('filter-select').value = filtroAtual;
    }

    renderizarTudo();
}

function fecharModalConflito() {
    document.getElementById('modal-conflito').classList.remove('open');
}

function removerAula(diaIdx, horarioIdx, aulaId) {
    matrizTemporal[diaIdx][horarioIdx] = matrizTemporal[diaIdx][horarioIdx].filter(a => a.id !== aulaId);
    renderizarTudo();
}

function prepararSlotVazio(diaIdx, horarioIdx) {
    document.getElementById('select-dia').value = String(diaIdx);
    document.getElementById('select-horario').value = String(horarioIdx);
    if (modoVisao === 'turma' && filtroAtual) {
        document.getElementById('select-turma').value = filtroAtual;
    } else if (modoVisao === 'professor' && filtroAtual) {
        document.getElementById('select-professor').value = filtroAtual;
    }
    document.getElementById('select-disciplina').focus();
}

// =========================================================================
// 4. ANÁLISE DE CONFLITOS E ESTATÍSTICAS
// =========================================================================
function analisarConflitos() {
    const aulaEmConflitoIds = new Set();
    const celulasEmConflito = new Set();
    let totalConflitos = 0;
    let primeiraDescricao = '';
    primeiroConflitoCoords = null;

    for (let d = 0; d < DIAS.length; d++) {
        for (let h = 0; h < HORARIOS.length; h++) {
            const aulasSlot = matrizTemporal[d][h];
            for (let i = 0; i < aulasSlot.length; i++) {
                for (let j = i + 1; j < aulasSlot.length; j++) {
                    const a1 = aulasSlot[i];
                    const a2 = aulasSlot[j];
                    const choqueProf = a1.professor === a2.professor;
                    const choqueTurma = a1.turma === a2.turma;

                    if (choqueProf || choqueTurma) {
                        totalConflitos++;
                        aulaEmConflitoIds.add(a1.id);
                        aulaEmConflitoIds.add(a2.id);
                        celulasEmConflito.add(`${d}-${h}`);

                        if (!primeiroConflitoCoords) {
                            primeiroConflitoCoords = { diaIdx: d, horarioIdx: h, aula: a2 };
                            const tipo = choqueProf && choqueTurma
                                ? 'professor e turma simultâneos'
                                : choqueProf
                                    ? `professor ${a1.professor}`
                                    : `turma ${a1.turma}`;
                            primeiraDescricao = `Choque de ${tipo} em ${DIAS[d]}-feira (${HORARIOS[h].label} - ${HORARIOS[h].hora}).`;
                        }
                    }
                }
            }
        }
    }

    return { aulaEmConflitoIds, celulasEmConflito, totalConflitos, primeiraDescricao };
}

function focarPrimeiroConflito() {
    if (!primeiroConflitoCoords) return;
    const { diaIdx, horarioIdx, aula } = primeiroConflitoCoords;

    if (modoVisao === 'turma' && aula.turma) {
        filtroAtual = aula.turma;
        document.getElementById('filter-select').value = filtroAtual;
    } else if (modoVisao === 'professor' && aula.professor) {
        filtroAtual = aula.professor;
        document.getElementById('filter-select').value = filtroAtual;
    }

    renderizarTabela();

    const alvo = document.getElementById(`cell-${diaIdx}-${horarioIdx}`);
    if (alvo) {
        alvo.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    }
}

function atualizarEstatisticas(totalConflitos, primeiraDescricao) {
    let totalAulas = 0;
    const turmasAtivas = new Set();

    for (let d = 0; d < DIAS.length; d++) {
        for (let h = 0; h < HORARIOS.length; h++) {
            matrizTemporal[d][h].forEach(aula => {
                totalAulas++;
                turmasAtivas.add(aula.turma);
            });
        }
    }

    document.getElementById('stat-total').textContent = String(totalAulas);
    document.getElementById('stat-profs').textContent = String(professores.length);
    document.getElementById('stat-turmas').textContent = String(turmasAtivas.size);

    const statConflicts = document.getElementById('stat-conflicts');
    const cardConflicts = document.getElementById('card-conflicts');
    const banner = document.getElementById('conflict-banner');

    statConflicts.textContent = String(totalConflitos);

    if (totalConflitos > 0) {
        statConflicts.style.color = '#f87171';
        cardConflicts.classList.remove('green');
        cardConflicts.classList.add('danger');
        banner.classList.add('active');
        document.getElementById('banner-desc').textContent = primeiraDescricao;
    } else {
        statConflicts.style.color = '#10b981';
        cardConflicts.classList.remove('danger');
        cardConflicts.classList.add('green');
        banner.classList.remove('active');
    }
}

// =========================================================================
// 5. RENDERIZAÇÃO DA GRADE SEMANAL
// =========================================================================
function renderizarTudo() {
    const infoConflitos = analisarConflitos();
    atualizarEstatisticas(infoConflitos.totalConflitos, infoConflitos.primeiraDescricao);
    renderizarTabela(infoConflitos);
}

function aulaVisivelNoFiltro(aula) {
    if (modoVisao === 'geral') return true;
    if (modoVisao === 'turma') return !filtroAtual || aula.turma === filtroAtual;
    if (modoVisao === 'professor') return !filtroAtual || aula.professor === filtroAtual;
    return true;
}

function renderizarTabela(infoConflitos = analisarConflitos()) {
    const tbody = document.getElementById('tabela-corpo');
    const { aulaEmConflitoIds, celulasEmConflito } = infoConflitos;

    let html = '';

    for (let h = 0; h < HORARIOS.length; h++) {
        html += '<tr>';
        html += `
            <td class="time-col">
                <div class="time-label">${escapeHtml(HORARIOS[h].label)}</div>
                <div class="time-sub">${escapeHtml(HORARIOS[h].hora)}</div>
            </td>
        `;

        for (let d = 0; d < DIAS.length; d++) {
            const aulasNoSlot = matrizTemporal[d][h].filter(aulaVisivelNoFiltro);
            const temConflitoCelula = celulasEmConflito.has(`${d}-${h}`) && aulasNoSlot.some(a => aulaEmConflitoIds.has(a.id));

            html += `<td id="cell-${d}-${h}" class="${temConflitoCelula ? 'cell-conflict' : ''}">`;

            if (aulasNoSlot.length === 0) {
                html += `
                    <div class="empty-slot" onclick="prepararSlotVazio(${d}, ${h})">
                        + Livre
                    </div>
                `;
            } else {
                aulasNoSlot.forEach(aula => {
                    const emConflito = aulaEmConflitoIds.has(aula.id);
                    html += `
                        <div class="lesson-card ${emConflito ? 'conflict' : ''}">
                            <button type="button" class="remove-lesson" title="Remover aula" onclick="removerAula(${d}, ${h}, '${aula.id}')">×</button>
                            ${emConflito ? '<span class="conflict-tag">Conflito</span>' : ''}
                            <div class="lesson-subject">${escapeHtml(aula.disciplina)}</div>
                            <div class="lesson-detail"><strong>Turma:</strong> ${escapeHtml(aula.turma)}</div>
                            <div class="lesson-detail"><strong>Prof.:</strong> ${escapeHtml(aula.professor)}</div>
                        </div>
                    `;
                });
            }

            html += '</td>';
        }

        html += '</tr>';
    }

    tbody.innerHTML = html;
}

// =========================================================================
// 6. EDIÇÃO DE CADASTROS E LIMPEZA DA GRADE
// =========================================================================
function abrirModalEditar() {
    renderizarListasEdicao();
    document.getElementById('modal-editar').classList.add('open');
}

function fecharModalEditar() {
    document.getElementById('modal-editar').classList.remove('open');
}

function adicionarItem(tipo) {
    const mapaInputs = {
        professor: { inputId: 'novo-prof', lista: professores },
        turma: { inputId: 'novo-turma', lista: turmas },
        disciplina: { inputId: 'novo-disc', lista: disciplinas }
    };

    const cfg = mapaInputs[tipo];
    if (!cfg) return;

    const input = document.getElementById(cfg.inputId);
    const valor = input.value.trim();
    if (!valor) return;

    if (!cfg.lista.includes(valor)) {
        cfg.lista.push(valor);
        if (tipo === 'turma' && modoVisao === 'turma' && !filtroAtual) {
            filtroAtual = valor;
        }
        if (tipo === 'professor' && modoVisao === 'professor' && !filtroAtual) {
            filtroAtual = valor;
        }
    }

    input.value = '';
    atualizarSelectsDinamicos();
    renderizarTudo();
}

function removerItem(tipo, index) {
    const mapaListas = {
        professor: professores,
        turma: turmas,
        disciplina: disciplinas
    };
    const lista = mapaListas[tipo];
    if (!lista) return;

    lista.splice(index, 1);
    atualizarSelectsDinamicos();
    renderizarTudo();
}

function renderizarListasEdicao() {
    renderListaSimples('lista-profs', professores, 'professor');
    renderListaSimples('lista-turmas', turmas, 'turma');
    renderListaSimples('lista-discs', disciplinas, 'disciplina');
}

function renderListaSimples(elementId, array, tipo) {
    const ul = document.getElementById(elementId);
    if (!ul) return;

    ul.innerHTML = array.map((item, idx) => `
        <li>
            <span>${escapeHtml(item)}</span>
            <button type="button" title="Remover" onclick="removerItem('${tipo}', ${idx})">×</button>
        </li>
    `).join('');
}

function limparTudo() {
    matrizTemporal = criarMatrizVazia();
    renderizarTudo();
}

function escapeHtml(texto) {
    return String(texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}