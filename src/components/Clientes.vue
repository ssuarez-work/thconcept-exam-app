<script setup>
import { ref, reactive, onMounted, watch } from "vue";
import api from "../services/api";

const clientes = ref([]);
const loading = ref(false);
const errorMsg = ref("");

const q = ref("");
const perPage = ref(10);
const meta = reactive({
  current_page: 1,
  last_page: 1,
  total: 0,
  per_page: 10,
});

const showForm = ref(false);
const isEditing = ref(false);
const form = reactive({
  id: null,
  nombre: "",
  apellido_paterno: "",
  apellido_materno: "",
  correo: "",
  telefono: "",
  estatus: true,
});
const formErrors = reactive({});

const showDelete = ref(false);
const deleting = reactive({
  id: null,
  nombre: "",
});

function resetForm() {
  form.id = null;
  form.nombre = "";
  form.apellido_paterno = "";
  form.apellido_materno = "";
  form.correo = "";
  form.telefono = "";
  form.estatus = true;
  Object.keys(formErrors).forEach(k => delete formErrors[k]);
}

function applyErrors(err) {
  Object.keys(formErrors).forEach(k => delete formErrors[k]);
  if (err?.response?.data?.errors) {
    Object.assign(formErrors, err.response.data.errors);
  } else if (err?.response?.data?.message) {
    formErrors.general = [err.response.data.message];
  } else {
    formErrors.general = ["Ocurrió un error inesperado."];
  }
}

function normalizeItems(arr) {
  return arr.map(x => ({
    ...x,
    id: x.id ?? x.id_cliente ?? x.cliente_id ?? x.ID ?? x.pk ?? x.PK
  }));
}

async function loadClientes(page = 1) {
  loading.value = true;
  errorMsg.value = "";
  try {
    const { data } = await api.get("/clientes", {
      params: { q: q.value || undefined, page, per_page: perPage.value },
    });

    if (Array.isArray(data?.data)) {
      const items = normalizeItems(data.data);
      clientes.value = items;
      if (data.meta) {
        meta.current_page = data.meta.current_page;
        meta.last_page = data.meta.last_page;
        meta.total = data.meta.total;
        meta.per_page = data.meta.per_page;
      } else {
        meta.current_page = 1;
        meta.last_page = 1;
        meta.total = items.length;
        meta.per_page = items.length;
      }
    } else {
      const items = normalizeItems(Array.isArray(data) ? data : []);
      clientes.value = items;
      meta.current_page = 1;
      meta.last_page = 1;
      meta.total = items.length;
      meta.per_page = items.length;
    }
  } catch (err) {
    console.error(err);
    errorMsg.value = "No se pudieron cargar los clientes.";
  } finally {
    loading.value = false;
  }
}

function onSearch() { loadClientes(1); }
function clearSearch() { q.value = ""; loadClientes(1); }

function openCreate() {
  resetForm();
  isEditing.value = false;
  showForm.value = true;
}
async function submitCreate() {
  try {
    const payload = {
      nombre: form.nombre,
      apellido_paterno: form.apellido_paterno,
      apellido_materno: form.apellido_materno || null,
      correo: form.correo,
      telefono: form.telefono || null,
      estatus: !!form.estatus,
    };
    await api.post("/clientes", payload);
    showForm.value = false;
    await loadClientes(meta.current_page);
  } catch (err) {
    applyErrors(err);
  }
}

function openEdit(cliente) {
  resetForm();
  isEditing.value = true;
  form.id = cliente.id ?? cliente.id_cliente ?? cliente.cliente_id ?? cliente.ID ?? cliente.pk;
  form.nombre = cliente.nombre ?? "";
  form.apellido_paterno = cliente.apellido_paterno ?? "";
  form.apellido_materno = cliente.apellido_materno ?? "";
  form.correo = cliente.correo ?? "";
  form.telefono = cliente.telefono ?? "";
  form.estatus = !!cliente.estatus;
  showForm.value = true;
}
async function submitEdit() {
  try {
    if (!form.id) {
      formErrors.general = ["No se puede editar: id de cliente no encontrado."];
      return;
    }
    const payload = {
      nombre: form.nombre,
      apellido_paterno: form.apellido_paterno,
      apellido_materno: form.apellido_materno ?? null,
      correo: form.correo,
      telefono: form.telefono ?? null,
      estatus: !!form.estatus,
    };
    await api.put(`/clientes/${form.id}`, payload);
    showForm.value = false;
    await loadClientes(meta.current_page);
  } catch (err) {
    applyErrors(err);
  }
}

function openDelete(cliente) {
  deleting.id = cliente.id ?? cliente.id_cliente ?? cliente.cliente_id ?? cliente.ID ?? cliente.pk;
  deleting.nombre = `${cliente.nombre} ${cliente.apellido_paterno ?? ""}`.trim();
  showDelete.value = true;
}
async function confirmDelete() {
  try {
    await api.delete(`/clientes/${deleting.id}`);
    showDelete.value = false;
    if (clientes.value.length === 1 && meta.current_page > 1) {
      await loadClientes(meta.current_page - 1);
    } else {
      await loadClientes(meta.current_page);
    }
  } catch (err) {
    console.error(err);
    alert("No se pudo eliminar el cliente.");
  }
}

function goTo(page) {
  if (page < 1 || page > meta.last_page) return;
  loadClientes(page);
}

onMounted(() => loadClientes(1));
watch(perPage, () => loadClientes(1));

const clientesAll = ref([]);
async function loadClientesForSelect() {
  try {
    const { data } = await api.get("/clientes", { params: { per_page: "all" } });
    const items = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
    clientesAll.value = normalizeItems(items);
  } catch (e) {
    console.warn("No se pudieron cargar clientes para el select", e);
    clientesAll.value = [];
  }
}

const ventas = ref([]);
const v_loading = ref(false);
const v_errorMsg = ref("");

const v_q = ref("");
const v_estatus = ref("");
const v_date_from = ref("");
const v_date_to   = ref("");
const v_perPage = ref(10);

const v_meta = reactive({
  current_page: 1,
  last_page: 1,
  total: 0,
  per_page: 10,
});

const v_showForm = ref(false);
const v_isEditing = ref(false);
const v_form = reactive({
  id: null,
  fk_cliente: null,
  monto: null,
  estatus: "pendiente",
});
const v_formErrors = reactive({});

const v_showDelete = ref(false);
const v_deleting = reactive({
  id: null,
  label: "",
});

function v_applyErrors(err) {
  Object.keys(v_formErrors).forEach(k => delete v_formErrors[k]);
  if (err?.response?.data?.errors) {
    Object.assign(v_formErrors, err.response.data.errors);
  } else if (err?.response?.data?.message) {
    v_formErrors.general = [err.response.data.message];
  } else {
    v_formErrors.general = ["Ocurrió un error inesperado."];
  }
}

function v_normalize(arr) {
  return arr.map(v => ({
    ...v,
    id: v.id ?? v.id_venta ?? v.ID ?? v.pk,
    fk_cliente: v.fk_cliente ?? v.id_cliente ?? v.cliente_id ?? null,
    cliente_nombre: v.cliente?.nombre
      ?? v.cliente_nombre
      ?? v.nombre_cliente
      ?? null
  }));
}

async function loadVentas(page = 1) {
  v_loading.value = true;
  v_errorMsg.value = "";
  try {
    const { data } = await api.get("/ventas", {
      params: {
        q: v_q.value || undefined,
        estatus: v_estatus.value || undefined,
        date_from: v_date_from.value || undefined,
        date_to: v_date_to.value || undefined,
        page,
        per_page: v_perPage.value,
      },
    });

    if (Array.isArray(data?.data)) {
      const items = v_normalize(data.data);
      ventas.value = items;
      if (data.meta) {
        v_meta.current_page = data.meta.current_page;
        v_meta.last_page = data.meta.last_page;
        v_meta.total = data.meta.total;
        v_meta.per_page = data.meta.per_page;
      } else {
        v_meta.current_page = 1;
        v_meta.last_page = 1;
        v_meta.total = items.length;
        v_meta.per_page = items.length;
      }
    } else {
      const items = v_normalize(Array.isArray(data) ? data : []);
      ventas.value = items;
      v_meta.current_page = 1;
      v_meta.last_page = 1;
      v_meta.total = items.length;
      v_meta.per_page = items.length;
    }
  } catch (err) {
    console.error(err);
    v_errorMsg.value = "No se pudieron cargar las ventas.";
  } finally {
    v_loading.value = false;
  }
}

function v_onSearch() {
  if (v_date_from.value && v_date_to.value) {
    const from = new Date(v_date_from.value);
    const to   = new Date(v_date_to.value);
    if (from > to) [v_date_from.value, v_date_to.value] = [v_date_to.value, v_date_from.value];
  }
  loadVentas(1);
}
function v_clearFilters() {
  v_q.value = "";
  v_estatus.value = "";
  v_date_from.value = "";
  v_date_to.value = "";
  loadVentas(1);
}

function v_resetForm() {
  v_form.id = null;
  v_form.fk_cliente = null;
  v_form.monto = null;
  v_form.estatus = "pendiente";
  Object.keys(v_formErrors).forEach(k => delete v_formErrors[k]);
}

function v_openCreate() {
  v_resetForm();
  v_isEditing.value = false;
  v_showForm.value = true;
}
async function v_submitCreate() {
  try {
    const payload = {
      fk_cliente: v_form.fk_cliente,
      monto: Number(v_form.monto),
      estatus: v_form.estatus,
    };
    await api.post("/ventas", payload);
    v_showForm.value = false;
    await loadVentas(v_meta.current_page);
  } catch (err) {
    v_applyErrors(err);
  }
}

function v_openEdit(venta) {
  v_resetForm();
  v_isEditing.value = true;
  v_form.id = venta.id ?? venta.id_venta;
  v_form.fk_cliente = venta.fk_cliente ?? null;
  v_form.monto = venta.monto ?? null;
  v_form.estatus = venta.estatus ?? "pendiente";
  v_showForm.value = true;
}
async function v_submitEdit() {
  try {
    if (!v_form.id) {
      v_formErrors.general = ["No se puede editar: id de la venta no encontrado."];
      return;
    }
    const payload = {
      fk_cliente: v_form.fk_cliente,
      monto: Number(v_form.monto),
      estatus: v_form.estatus,
    };
    await api.put(`/ventas/${v_form.id}`, payload);
    v_showForm.value = false;
    await loadVentas(v_meta.current_page);
  } catch (err) {
    v_applyErrors(err);
  }
}

function v_openDelete(venta) {
  v_deleting.id = venta.id ?? venta.id_venta;
  const etiqueta = venta.cliente_nombre
    ? `${venta.cliente_nombre} (${venta.fk_cliente})`
    : `Cliente #${venta.fk_cliente}`;
  v_deleting.label = `${etiqueta} — $${venta.monto}`;
  v_showDelete.value = true;
}
async function v_confirmDelete() {
  try {
    await api.delete(`/ventas/${v_deleting.id}`);
    v_showDelete.value = false;
    if (ventas.value.length === 1 && v_meta.current_page > 1) {
      await loadVentas(v_meta.current_page - 1);
    } else {
      await loadVentas(v_meta.current_page);
    }
  } catch (err) {
    console.error(err);
    alert("No se pudo eliminar la venta.");
  }
}

function v_goTo(page) {
  if (page < 1 || page > v_meta.last_page) return;
  loadVentas(page);
}

onMounted(() => {
  loadVentas(1);
  loadClientesForSelect();
});
watch(v_perPage, () => loadVentas(1));
</script>

<template>
  <div>
    <!-- ======================= -->
    <!-- Sección CLIENTES -->
    <!-- ======================= -->
    <div class="d-flex align-items-center justify-content-between mb-3">
      <div>
        <h1 class="h4 mb-1">Clientes</h1>
        <div class="text-muted">Gestión de clientes</div>
      </div>
      <div class="d-flex gap-2">
        <button class="btn btn-outline-secondary btn-sm" @click="loadClientes(meta.current_page)" :disabled="loading">
          <span v-if="loading" class="spinner-border spinner-border-sm me-1"></span>
          Recargar
        </button>
        <button class="btn btn-primary btn-sm" @click="openCreate">Nuevo</button>
      </div>
    </div>

    <!-- filtros clientes -->
    <div class="row g-2 align-items-center mb-3">
      <div class="col-sm-6 col-md-5">
        <input
          v-model.trim="q"
          @keyup.enter="onSearch"
          class="form-control"
          placeholder="Buscar por nombre, apellidos, teléfono o correo"
        />
      </div>
      <div class="col-auto">
        <button class="btn btn-outline-primary" @click="onSearch">Buscar</button>
      </div>
      <div class="col-auto" v-if="q">
        <button class="btn btn-outline-secondary" @click="clearSearch">Limpiar</button>
      </div>
      <div class="col-auto ms-auto">
        <select v-model.number="perPage" class="form-select">
          <option :value="5">5</option>
          <option :value="10">10</option>
          <option :value="25">25</option>
          <option :value="50">50</option>
        </select>
      </div>
    </div>

    <div v-if="errorMsg" class="alert alert-danger">{{ errorMsg }}</div>

    <!-- tabla clientes -->
    <div class="table-responsive">
      <table class="table table-hover align-middle">
        <thead class="table-light">
          <tr>
            <th style="width:80px">#</th>
            <th>Nombre</th>
            <th>Apellido Paterno</th>
            <th>Apellido Materno</th>
            <th>Correo</th>
            <th>Teléfono</th>
            <th style="width:160px">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!loading && clientes.length === 0">
            <td colspan="7" class="text-center text-muted py-4">Sin resultados.</td>
          </tr>
          <tr v-for="c in clientes" :key="c.id">
            <th scope="row">{{ c.id }}</th>
            <td>{{ c.nombre }}</td>
            <td>{{ c.apellido_paterno }}</td>
            <td>{{ c.apellido_materno }}</td>
            <td><a :href="`mailto:${c.correo}`" class="text-decoration-none">{{ c.correo }}</a></td>
            <td>{{ c.telefono }}</td>
            <td class="d-flex gap-2">
              <button class="btn btn-sm btn-outline-primary" @click="openEdit(c)">Editar</button>
              <button class="btn btn-sm btn-outline-danger" @click="openDelete(c)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- paginación clientes -->
    <nav v-if="meta.last_page > 1" class="mt-2">
      <ul class="pagination pagination-sm mb-0">
        <li class="page-item" :class="{ disabled: meta.current_page === 1 }">
          <button class="page-link" @click="goTo(meta.current_page - 1)">«</button>
        </li>
        <li class="page-item" v-for="p in meta.last_page" :key="p" :class="{ active: p === meta.current_page }">
          <button class="page-link" @click="goTo(p)">{{ p }}</button>
        </li>
        <li class="page-item" :class="{ disabled: meta.current_page === meta.last_page }">
          <button class="page-link" @click="goTo(meta.current_page + 1)">»</button>
        </li>
      </ul>
    </nav>

    <!-- Modal Cliente -->
    <div class="modal fade" :class="{ show: showForm }" style="display: block;" v-if="showForm" aria-modal="true" role="dialog">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h2 class="modal-title h5">{{ isEditing ? "Editar cliente" : "Nuevo cliente" }}</h2>
            <button type="button" class="btn-close" @click="showForm=false"></button>
          </div>
          <div class="modal-body">
            <div v-if="formErrors.general" class="alert alert-danger">{{ formErrors.general[0] }}</div>

            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label">Nombre</label>
                <input v-model.trim="form.nombre" class="form-control" />
                <div v-if="formErrors.nombre" class="text-danger small">{{ formErrors.nombre[0] }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label">Apellido paterno</label>
                <input v-model.trim="form.apellido_paterno" class="form-control" />
                <div v-if="formErrors.apellido_paterno" class="text-danger small">{{ formErrors.apellido_paterno[0] }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label">Apellido materno</label>
                <input v-model.trim="form.apellido_materno" class="form-control" />
                <div v-if="formErrors.apellido_materno" class="text-danger small">{{ formErrors.apellido_materno[0] }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label">Correo</label>
                <input v-model.trim="form.correo" type="email" class="form-control" />
                <div v-if="formErrors.correo" class="text-danger small">{{ formErrors.correo[0] }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label">Teléfono</label>
                <input v-model.trim="form.telefono" class="form-control" />
                <div v-if="formErrors.telefono" class="text-danger small">{{ formErrors.telefono[0] }}</div>
              </div>
              <div class="col-md-6 d-flex align-items-end">
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" v-model="form.estatus" :true-value="true" :false-value="false" id="chkEstatus">
                  <label for="chkEstatus" class="form-check-label">Activo</label>
                </div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="showForm=false">Cancelar</button>
            <button class="btn btn-primary" @click="isEditing ? submitEdit() : submitCreate()">
              {{ isEditing ? "Guardar cambios" : "Crear" }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" v-if="showForm"></div>

    <!-- Modal delete cliente -->
    <div class="modal fade" :class="{ show: showDelete }" style="display: block;" v-if="showDelete" aria-modal="true" role="dialog">
      <div class="modal-dialog modal-sm">
        <div class="modal-content">
          <div class="modal-header">
            <h2 class="modal-title h6">Eliminar cliente</h2>
            <button type="button" class="btn-close" @click="showDelete=false"></button>
          </div>
          <div class="modal-body">
            ¿Seguro que deseas eliminar a <strong>{{ deleting.nombre }}</strong>?
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="showDelete=false">Cancelar</button>
            <button class="btn btn-danger" @click="confirmDelete">Eliminar</button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" v-if="showDelete"></div>

    <hr class="my-5" />

    <!-- ======================= -->
    <!-- Sección VENTAS -->
    <!-- ======================= -->
    <div class="d-flex align-items-center justify-content-between mb-3">
      <div>
        <h2 class="h4 mb-1">Ventas</h2>
        <div class="text-muted">Gestión de ventas</div>
      </div>
      <div class="d-flex gap-2">
        <button class="btn btn-outline-secondary btn-sm" @click="loadVentas(v_meta.current_page)" :disabled="v_loading">
          <span v-if="v_loading" class="spinner-border spinner-border-sm me-1"></span>
          Recargar
        </button>
        <button class="btn btn-primary btn-sm" @click="v_openCreate">Nueva venta</button>
      </div>
    </div>

    <!-- filtros ventas -->
    <div class="row g-2 align-items-center mb-3">
      <div class="col-sm-5 col-md-4">
        <input
          v-model.trim="v_q"
          @keyup.enter="v_onSearch"
          class="form-control"
          placeholder="Buscar por cliente (nombre, apellidos o id)"
        />
      </div>

      <!-- rango de fechas -->
      <div class="col-auto">
        <input v-model="v_date_from" type="date" class="form-control" aria-label="Desde" title="Desde" />
      </div>
      <div class="col-auto">
        <input v-model="v_date_to" type="date" class="form-control" aria-label="Hasta" title="Hasta" />
      </div>

      <div class="col-sm-4 col-md-3">
        <select v-model="v_estatus" class="form-select">
          <option value="">Todos los estatus</option>
          <option value="pendiente">Pendiente</option>
          <option value="vendido">Vendido</option>
          <option value="pagado">Pagado</option>
        </select>
      </div>

      <div class="col-auto">
        <button class="btn btn-outline-primary" @click="v_onSearch">Filtrar</button>
      </div>
      <div class="col-auto" v-if="v_q || v_estatus || v_date_from || v_date_to">
        <button class="btn btn-outline-secondary" @click="v_clearFilters">Limpiar</button>
      </div>
      <div class="col-auto ms-auto">
        <select v-model.number="v_perPage" class="form-select">
          <option :value="5">5</option>
          <option :value="10">10</option>
          <option :value="25">25</option>
          <option :value="50">50</option>
        </select>
      </div>
    </div>

    <div v-if="v_errorMsg" class="alert alert-danger">{{ v_errorMsg }}</div>

    <!-- tabla ventas -->
    <div class="table-responsive">
      <table class="table table-hover align-middle">
        <thead class="table-light">
          <tr>
            <th style="width:80px">#</th>
            <th>Cliente</th>
            <th>Monto</th>
            <th>Estatus</th>
            <th>Fecha</th>
            <th style="width:160px">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!v_loading && ventas.length === 0">
            <td colspan="6" class="text-center text-muted py-4">Sin resultados.</td>
          </tr>
          <tr v-for="v in ventas" :key="v.id">
            <th scope="row">{{ v.id }}</th>
            <td>
              <span v-if="v.cliente_nombre">{{ v.cliente_nombre }}</span>
              <span v-else>#{{ v.fk_cliente }}</span>
            </td>
            <td>${{ Number(v.monto).toFixed(2) }}</td>
            <td>
              <span class="badge text-bg-secondary" v-if="v.estatus==='pendiente'">Pendiente</span>
              <span class="badge text-bg-info" v-else-if="v.estatus==='vendido'">Vendido</span>
              <span class="badge text-bg-success" v-else-if="v.estatus==='pagado'">Pagado</span>
              <span v-else class="badge text-bg-light">{{ v.estatus }}</span>
            </td>
            <td>{{ (v.created_at ?? '').toString().replace('T',' ').substring(0,19) }}</td>
            <td class="d-flex gap-2">
              <button class="btn btn-sm btn-outline-primary" @click="v_openEdit(v)">Editar</button>
              <button class="btn btn-sm btn-outline-danger" @click="v_openDelete(v)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- paginación ventas -->
    <nav v-if="v_meta.last_page > 1" class="mt-2">
      <ul class="pagination pagination-sm mb-0">
        <li class="page-item" :class="{ disabled: v_meta.current_page === 1 }">
          <button class="page-link" @click="v_goTo(v_meta.current_page - 1)">«</button>
        </li>
        <li class="page-item" v-for="p in v_meta.last_page" :key="p" :class="{ active: p === v_meta.current_page }">
          <button class="page-link" @click="v_goTo(p)">{{ p }}</button>
        </li>
        <li class="page-item" :class="{ disabled: v_meta.current_page === v_meta.last_page }">
          <button class="page-link" @click="v_goTo(v_meta.current_page + 1)">»</button>
        </li>
      </ul>
    </nav>

    <!-- Modal Venta -->
    <div class="modal fade" :class="{ show: v_showForm }" style="display: block;" v-if="v_showForm" aria-modal="true" role="dialog">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h2 class="modal-title h5">{{ v_isEditing ? "Editar venta" : "Nueva venta" }}</h2>
            <button type="button" class="btn-close" @click="v_showForm=false"></button>
          </div>
          <div class="modal-body">
            <div v-if="v_formErrors.general" class="alert alert-danger">{{ v_formErrors.general[0] }}</div>

            <div class="row g-3">
              <div class="col-md-7">
                <label class="form-label">Cliente</label>
                <select v-model.number="v_form.fk_cliente" class="form-select">
                  <option :value="null" disabled>Selecciona...</option>
                  <option v-for="c in clientesAll" :key="c.id" :value="c.id">
                    {{ c.nombre }} {{ c.apellido_paterno }}
                  </option>
                </select>
                <div v-if="v_formErrors.fk_cliente" class="text-danger small">{{ v_formErrors.fk_cliente[0] }}</div>
              </div>
              <div class="col-md-5">
                <label class="form-label">Monto</label>
                <input v-model.number="v_form.monto" type="number" min="0" step="0.01" class="form-control" />
                <div v-if="v_formErrors.monto" class="text-danger small">{{ v_formErrors.monto[0] }}</div>
              </div>
              <div class="col-md-6">
                <label class="form-label">Estatus</label>
                <select v-model="v_form.estatus" class="form-select">
                  <option value="pendiente">Pendiente</option>
                  <option value="vendido">Vendido</option>
                  <option value="pagado">Pagado</option>
                </select>
                <div v-if="v_formErrors.estatus" class="text-danger small">{{ v_formErrors.estatus[0] }}</div>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="v_showForm=false">Cancelar</button>
            <button class="btn btn-primary" @click="v_isEditing ? v_submitEdit() : v_submitCreate()">
              {{ v_isEditing ? "Guardar cambios" : "Crear" }}
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" v-if="v_showForm"></div>

    <!-- Modal delete venta -->
    <div class="modal fade" :class="{ show: v_showDelete }" style="display: block;" v-if="v_showDelete" aria-modal="true" role="dialog">
      <div class="modal-dialog modal-sm">
        <div class="modal-content">
          <div class="modal-header">
            <h2 class="modal-title h6">Eliminar venta</h2>
            <button type="button" class="btn-close" @click="v_showDelete=false"></button>
          </div>
          <div class="modal-body">
            ¿Seguro que deseas eliminar la venta de <strong>{{ v_deleting.label }}</strong>?
          </div>
          <div class="modal-footer">
            <button class="btn btn-outline-secondary" @click="v_showDelete=false">Cancelar</button>
            <button class="btn btn-danger" @click="v_confirmDelete">Eliminar</button>
          </div>
        </div>
      </div>
    </div>
    <div class="modal-backdrop fade show" v-if="v_showDelete"></div>
  </div>
</template>

<style scoped>
.modal { background: rgba(0,0,0,0.15); }
.modal .modal-dialog { margin-top: 10vh; }
.badge { font-weight: 500; }
</style>
