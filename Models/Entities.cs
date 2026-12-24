namespace GOZO;

public class Category { public int Id { get; set; } public string Name { get; set; } = ""; }
public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Key { get; set; } = "";
    public long Price { get; set; } // Centavos: evita errores de coma flotante.
    public int CategoryId { get; set; }
    public bool Active { get; set; } = true;
    [System.Text.Json.Serialization.JsonIgnore]
    public ProductImage? Image { get; set; }
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public string? ImageVersion { get; set; }
}
public class Customer
{
    public bool IsDefault { get; set; }
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Ci { get; set; } = "";
    public string Contact { get; set; } = "";
}
public class Sale
{
    public int? BranchId { get; set; }
    [System.Text.Json.Serialization.JsonIgnore] public Branch? Branch { get; set; }
    public int? CashSessionId { get; set; }
    public int? CreatedById { get; set; }
    public string CreatedBy { get; set; } = "";
    public string Revision { get; set; } = Guid.NewGuid().ToString();
    public int? CouponProductId { get; set; }
    public int CouponQuantity { get; set; }
    public int? CouponId { get; set; }
    public string CouponCode { get; set; } = "";
    public string CouponType { get; set; } = "";
    public decimal CouponValue { get; set; }

    public int Id { get; set; }
    public DateTime Date { get; set; }
    public int? CustomerId { get; set; }
    public Customer? Customer { get; set; }
    public string Payment { get; set; } = "";
    // Solo para MIXTO: importe efectivamente abonado por QR, en centavos.
    // El efectivo neto es Total - MixedQrAmount. Nunca se registra el billete ni el cambio.
    public long? MixedQrAmount { get; set; }
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public long CashPaid => Payment == "EFECTIVO" ? Total : Payment == "MIXTO" ? Total - (MixedQrAmount ?? 0) : 0;
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public long QrPaid => Payment == "QR" ? Total : Payment == "MIXTO" ? MixedQrAmount ?? 0 : 0;
    public string RequestId { get; set; } = "";
    public long Subtotal { get; set; }
    public long Discount { get; set; }
    public long Total { get; set; }
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public List<int> AppliedPromotionIds { get; set; } = new();
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public string PromotionNotice { get; set; } = "";
    public List<SaleLine> Lines { get; set; } = new();
}
public class SaleLine
{
    public int Id { get; set; }
    public int SaleId { get; set; }
    public int ProductId { get; set; }
    public Product? Product { get; set; }
    public string Name { get; set; } = ""; // Copia histórica.
    public long UnitPrice { get; set; }
    public int Quantity { get; set; }
    public long Discount { get; set; }
    public long Total { get; set; }
    public string Promotion { get; set; } = "";
}
public class Promotion
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string Type { get; set; } = "PORCENTAJE";
    public decimal Value { get; set; }
    public DateTime Start { get; set; }
    public DateTime End { get; set; }
    public bool Active { get; set; } = true;
    public PromotionRule? Rule { get; set; }
    [System.ComponentModel.DataAnnotations.Schema.NotMapped]
    public int MaxPurchasesPerCustomer => Rule?.MaxPurchasesPerCustomer ?? 1;
    public List<PromotionProduct> Products { get; set; } = new();
    public List<PromotionCustomer> Customers { get; set; } = new();
}
public class PromotionProduct { public int PromotionId { get; set; } public int ProductId { get; set; } public Product? Product { get; set; } }
public class PromotionCustomer { public int PromotionId { get; set; } public int CustomerId { get; set; } public Customer? Customer { get; set; } }
