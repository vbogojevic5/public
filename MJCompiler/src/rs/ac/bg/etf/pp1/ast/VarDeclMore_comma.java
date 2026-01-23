// generated with ast extension for cup
// version 0.8
// 23/0/2026 0:12:53


package rs.ac.bg.etf.pp1.ast;

public class VarDeclMore_comma extends VarDeclMore {

    private VarDecVar VarDecVar;
    private VarDeclMore VarDeclMore;

    public VarDeclMore_comma (VarDecVar VarDecVar, VarDeclMore VarDeclMore) {
        this.VarDecVar=VarDecVar;
        if(VarDecVar!=null) VarDecVar.setParent(this);
        this.VarDeclMore=VarDeclMore;
        if(VarDeclMore!=null) VarDeclMore.setParent(this);
    }

    public VarDecVar getVarDecVar() {
        return VarDecVar;
    }

    public void setVarDecVar(VarDecVar VarDecVar) {
        this.VarDecVar=VarDecVar;
    }

    public VarDeclMore getVarDeclMore() {
        return VarDeclMore;
    }

    public void setVarDeclMore(VarDeclMore VarDeclMore) {
        this.VarDeclMore=VarDeclMore;
    }

    public void accept(Visitor visitor) {
        visitor.visit(this);
    }

    public void childrenAccept(Visitor visitor) {
        if(VarDecVar!=null) VarDecVar.accept(visitor);
        if(VarDeclMore!=null) VarDeclMore.accept(visitor);
    }

    public void traverseTopDown(Visitor visitor) {
        accept(visitor);
        if(VarDecVar!=null) VarDecVar.traverseTopDown(visitor);
        if(VarDeclMore!=null) VarDeclMore.traverseTopDown(visitor);
    }

    public void traverseBottomUp(Visitor visitor) {
        if(VarDecVar!=null) VarDecVar.traverseBottomUp(visitor);
        if(VarDeclMore!=null) VarDeclMore.traverseBottomUp(visitor);
        accept(visitor);
    }

    public String toString(String tab) {
        StringBuffer buffer=new StringBuffer();
        buffer.append(tab);
        buffer.append("VarDeclMore_comma(\n");

        if(VarDecVar!=null)
            buffer.append(VarDecVar.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(VarDeclMore!=null)
            buffer.append(VarDeclMore.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        buffer.append(tab);
        buffer.append(") [VarDeclMore_comma]");
        return buffer.toString();
    }
}
