import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';
import { Product, ProductService } from '../../core/services/product.service';
import { Category, CategoryService } from '../../core/services/category.service';
import { Order, OrderService } from '../../core/services/order.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatSnackBarModule
  ],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit {
  private authService = inject(AuthService);
  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);
  private orderService = inject(OrderService);
  private snackBar = inject(MatSnackBar);

  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  orders = signal<Order[]>([]);
  isLoading = signal(false);

  userRole = computed(() => this.authService.getRole());
  isAdmin = computed(() => this.userRole() === 'ADMIN');

  totalProducts = computed(() => this.products().length);
  totalCategories = computed(() => this.categories().length);
  totalOrders = computed(() => this.orders().length);
  pendingOrders = computed(() => this.orders().filter((order) => order.estado === 'PENDIENTE').length);
  deliveredOrders = computed(() => this.orders().filter((order) => order.estado === 'ENTREGADO').length);
  cancelledOrders = computed(() => this.orders().filter((order) => order.estado === 'CANCELADO').length);
  lowStockProducts = computed(() => this.products().filter((product) => product.stock > 0 && product.stock < 5));
  outOfStockProducts = computed(() => this.products().filter((product) => product.stock === 0));
  outOfStockCount = computed(() => this.outOfStockProducts().length);
  deliveredRevenue = computed(() =>
    this.orders()
      .filter((order) => order.estado === 'ENTREGADO')
      .reduce((sum, order) => sum + Number(order.total ?? 0), 0)
  );
  recentOrders = computed(() =>
    [...this.orders()]
      .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
      .slice(0, 5)
  );

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    const currentUserId = this.authService.getUserId();
    const currentRole = this.authService.getRole();

    if (!currentUserId) {
      this.showSnackBar('No se pudo identificar al usuario autenticado.', 'snackbar-error');
      return;
    }

    this.isLoading.set(true);

    forkJoin({
      productsResponse: this.productService.getProducts(0, 200),
      categoriesResponse: this.categoryService.getCategories(),
      ordersResponse: currentRole === 'ADMIN'
        ? this.orderService.getOrders(0, 200)
        : this.orderService.getOrdersByUserId(currentUserId, 0, 200)
    }).subscribe({
      next: ({ productsResponse, categoriesResponse, ordersResponse }) => {
        this.products.set(productsResponse?.content ?? []);
        this.categories.set(categoriesResponse ?? []);
        this.orders.set(ordersResponse?.content ?? []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.showSnackBar('No se pudo cargar el dashboard.', 'snackbar-error');
      }
    });
  }

  protected getRevenueLabel(): string {
    return this.isAdmin() ? 'Ventas entregadas' : 'Total entregado';
  }

  protected getOrdersLabel(): string {
    return this.isAdmin() ? 'Pedidos totales' : 'Mis pedidos';
  }

  protected getOrderStateClass(state: string): string {
    return `badge-${state.toLowerCase()}`;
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
