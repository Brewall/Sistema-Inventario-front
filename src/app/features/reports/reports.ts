import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';
import { Order, OrderFilters, OrderService } from '../../core/services/order.service';

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatSnackBarModule
  ],
  templateUrl: './reports.html',
  styleUrl: './reports.css'
})
export class Reports implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private orderService = inject(OrderService);
  private snackBar = inject(MatSnackBar);

  isLoading = signal(false);
  allOrders = signal<Order[]>([]);
  filteredOrders = signal<Order[]>([]);

  filtersForm = this.fb.group({
    estado: [''],
    from: [''],
    to: ['']
  });

  displayedColumns = ['id', 'usuarioId', 'fecha', 'estado', 'items', 'total'];
  isAdmin = computed(() => this.authService.getRole() === 'ADMIN');
  totalOrders = computed(() => this.filteredOrders().length);
  totalRevenue = computed(() =>
    this.filteredOrders()
      .filter((order) => order.estado === 'ENTREGADO')
      .reduce((sum, order) => sum + Number(order.total ?? 0), 0)
  );
  pendingOrders = computed(() => this.filteredOrders().filter((order) => order.estado === 'PENDIENTE').length);
  averageTicket = computed(() => {
    const delivered = this.filteredOrders().filter((order) => order.estado === 'ENTREGADO');
    if (delivered.length === 0) {
      return 0;
    }
    return delivered.reduce((sum, order) => sum + Number(order.total ?? 0), 0) / delivered.length;
  });

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    const userId = this.authService.getUserId();
    if (!userId) {
      this.showSnackBar('No se pudo identificar al usuario autenticado.', 'snackbar-error');
      return;
    }

    this.isLoading.set(true);
    const rawFilters = this.filtersForm.getRawValue();
    const filters: OrderFilters = {
      estado: rawFilters.estado || undefined,
      from: rawFilters.from ? `${rawFilters.from}T00:00:00` : undefined,
      to: rawFilters.to ? `${rawFilters.to}T23:59:59` : undefined
    };

    const request$ = this.isAdmin()
      ? this.orderService.getOrders(0, 300, filters)
      : this.orderService.getOrdersByUserId(userId, 0, 300);

    request$.subscribe({
      next: (response) => {
        const orders = response?.content ?? [];
        this.allOrders.set(orders);
        this.filteredOrders.set(this.isAdmin() ? orders : this.applyClientFilters(orders));
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.showSnackBar('No se pudo cargar el reporte de pedidos.', 'snackbar-error');
      }
    });
  }

  applyFilters(): void {
    if (this.isAdmin()) {
      this.loadOrders();
      return;
    }

    this.filteredOrders.set(this.applyClientFilters(this.allOrders()));
  }

  resetFilters(): void {
    this.filtersForm.reset({
      estado: '',
      from: '',
      to: ''
    });
    this.applyFilters();
  }

  exportCsv(): void {
    const rows = this.filteredOrders().map((order) => ({
      id: order.id ?? '',
      usuarioId: order.usuarioId,
      fecha: order.fecha,
      estado: order.estado,
      items: order.items.length,
      productos: order.items.map((item) => item.productoNombre ?? `Producto #${item.productoId}`).join(' | '),
      total: order.total
    }));

    const header = ['id', 'usuarioId', 'fecha', 'estado', 'items', 'productos', 'total'];
    const csvLines = [
      header.join(','),
      ...rows.map((row) =>
        header
          .map((key) => `"${String(row[key as keyof typeof row] ?? '').replaceAll('"', '""')}"`)
          .join(',')
      )
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reporte-pedidos-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.showSnackBar('Reporte CSV generado correctamente.', 'snackbar-success');
  }

  protected formatItems(order: Order): string {
    return order.items
      .map((item) => `${item.productoNombre ?? `Producto #${item.productoId}`} x${item.cantidad}`)
      .join(', ');
  }

  private applyClientFilters(orders: Order[]): Order[] {
    const { estado, from, to } = this.filtersForm.getRawValue();
    const fromDate = from ? new Date(`${from}T00:00:00`).getTime() : null;
    const toDate = to ? new Date(`${to}T23:59:59`).getTime() : null;

    return orders.filter((order) => {
      const orderDate = new Date(order.fecha).getTime();
      const matchesState = !estado || order.estado === estado;
      const matchesFrom = fromDate == null || orderDate >= fromDate;
      const matchesTo = toDate == null || orderDate <= toDate;
      return matchesState && matchesFrom && matchesTo;
    });
  }

  private showSnackBar(message: string, panelClass: string): void {
    this.snackBar.open(message, 'Cerrar', {
      duration: 3000,
      horizontalPosition: 'right',
      verticalPosition: 'top',
      panelClass: [panelClass]
    });
  }
}
