import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';
import { Product, ProductService } from '../../core/services/product.service';
import { Category, CategoryService } from '../../core/services/category.service';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatCardModule,
    MatSnackBarModule
  ],
  templateUrl: './products.html',
  styleUrl: './products.css'
})
export class Products implements OnInit {
  private fb = inject(FormBuilder);
  private productService = inject(ProductService);
  private categoryService = inject(CategoryService);
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);

  products = signal<Product[]>([]);
  categories = signal<Category[]>([]);
  isLoading = signal(false);
  isSubmitting = signal(false);
  pendingDelete = signal<{ id: number; nombre: string } | null>(null);

  showForm = signal(false);
  isEditMode = signal(false);
  selectedProductId = signal<number | null>(null);

  productForm: FormGroup = this.fb.group({
    nombre: ['', [Validators.required, Validators.minLength(2)]],
    descripcion: ['', [Validators.required]],
    precio: [0, [Validators.required, Validators.min(0)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    categoriaId: [null, [Validators.required]]
  });

  displayedColumns: string[] = ['id', 'nombre', 'descripcion', 'categoria', 'precio', 'stock', 'acciones'];

  ngOnInit(): void {
    if (!this.canManage()) {
      this.displayedColumns = ['id', 'nombre', 'descripcion', 'categoria', 'precio', 'stock'];
    }
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    this.categoryService.getCategories().subscribe({
      next: (cats) => {
        this.categories.set(cats || []);
        this.loadProducts();
      },
      error: () => {
        this.isLoading.set(false);
        this.showSnackBar('Error al cargar las categorías.', 'snackbar-error');
      }
    });
  }

  loadProducts(): void {
    this.productService.getProducts().subscribe({
      next: (response) => {
        this.products.set(response?.content ?? []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
        this.showSnackBar('Error al cargar los productos.', 'snackbar-error');
      }
    });
  }

  getCategoryName(id: number): string {
    const cat = this.categories().find(c => c.id === id);
    return cat ? cat.nombre : 'Sin categoría';
  }

  openCreateForm(): void {
    this.isEditMode.set(false);
    this.selectedProductId.set(null);
    this.productForm.reset({
      nombre: '',
      descripcion: '',
      precio: 0,
      stock: 0,
      categoriaId: this.categories().length > 0 ? this.categories()[0].id : null
    });
    this.productForm.get('stock')?.enable();
    this.showForm.set(true);
  }

  openEditForm(product: Product): void {
    this.isEditMode.set(true);
    this.selectedProductId.set(product.id || null);
    this.productForm.patchValue({
      nombre: product.nombre,
      descripcion: product.descripcion,
      precio: product.precio,
      stock: product.stock,
      categoriaId: product.categoriaId
    });
    this.productForm.get('stock')?.disable();
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.productForm.reset();
  }

  onSubmit(): void {
    if (
      this.productForm.invalid &&
      !(this.isEditMode()
        && this.productForm.get('nombre')?.valid
        && this.productForm.get('descripcion')?.valid
        && this.productForm.get('precio')?.valid
        && this.productForm.get('categoriaId')?.valid)
    ) {
      this.showSnackBar('Por favor, rellene el formulario correctamente.', 'snackbar-error');
      return;
    }

    this.isSubmitting.set(true);
    const productData = this.productForm.getRawValue();

    if (this.isEditMode()) {
      const id = this.selectedProductId();
      if (id !== null) {
        const payload: Product = { ...productData, id };
        this.productService.updateProduct(id, payload).subscribe({
          next: () => {
            this.isSubmitting.set(false);
            this.showForm.set(false);
            this.showSnackBar('Producto actualizado exitosamente.', 'snackbar-success');
            this.loadProducts();
          },
          error: () => {
            this.isSubmitting.set(false);
            this.showSnackBar('Error al actualizar el producto.', 'snackbar-error');
          }
        });
      }
    } else {
      const payload: Product = { ...productData, id: 0 };
      this.productService.createProduct(payload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.showForm.set(false);
          this.showSnackBar('Producto creado exitosamente.', 'snackbar-success');
          this.loadProducts();
        },
        error: () => {
          this.isSubmitting.set(false);
          this.showSnackBar('Error al crear el producto.', 'snackbar-error');
        }
      });
    }
  }

  requestDeleteProduct(product: Product): void {
    if (!product.id) return;
    this.pendingDelete.set({
      id: product.id,
      nombre: product.nombre
    });
  }

  cancelDelete(): void {
    this.pendingDelete.set(null);
  }

  confirmDelete(): void {
    const pendingDelete = this.pendingDelete();
    if (!pendingDelete) return;

    this.productService.deleteProduct(pendingDelete.id).subscribe({
      next: () => {
        this.pendingDelete.set(null);
        this.showSnackBar('Producto eliminado exitosamente.', 'snackbar-success');
        this.loadProducts();
      },
      error: () => {
        this.showSnackBar('Error al eliminar el producto.', 'snackbar-error');
      }
    });
  }

  incrementStock(product: Product): void {
    if (!product.id) return;
    this.productService.incrementStock(product.id).subscribe({
      next: () => {
        this.loadProducts();
        this.showSnackBar(`Stock de ${product.nombre} incrementado.`, 'snackbar-success');
      },
      error: () => {
        this.showSnackBar('Error al incrementar el stock.', 'snackbar-error');
      }
    });
  }

  decrementStock(product: Product): void {
    if (!product.id) return;
    if (product.stock <= 0) {
      this.showSnackBar('El stock ya es 0.', 'snackbar-error');
      return;
    }
    this.productService.decrementStock(product.id).subscribe({
      next: () => {
        this.loadProducts();
        this.showSnackBar(`Stock de ${product.nombre} decrementado.`, 'snackbar-success');
      },
      error: () => {
        this.showSnackBar('Error al decrementar el stock.', 'snackbar-error');
      }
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

  protected canManage(): boolean {
    return this.authService.getRole() === 'ADMIN';
  }
}
