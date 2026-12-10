.class public Lcom/futebolcarreira/app/OrientBridge;
.super Ljava/lang/Object;

# Ponte JavaScript -> Android: o jogo pede "portrait" ou "landscape".

.field private act:Landroid/app/Activity;

.method public constructor <init>(Landroid/app/Activity;)V
    .registers 2
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, Lcom/futebolcarreira/app/OrientBridge;->act:Landroid/app/Activity;
    return-void
.end method

.method public setOrientation(Ljava/lang/String;)V
    .registers 4
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation
    const-string v0, "landscape"
    invoke-virtual {v0, p1}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v0
    if-eqz v0, :cond_portrait
    const/4 v0, 0x6
    goto :goto_set
    :cond_portrait
    const/4 v0, 0x7
    :goto_set
    iget-object v1, p0, Lcom/futebolcarreira/app/OrientBridge;->act:Landroid/app/Activity;
    invoke-virtual {v1, v0}, Landroid/app/Activity;->setRequestedOrientation(I)V
    return-void
.end method
