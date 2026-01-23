// generated with ast extension for cup
// version 0.8
// 23/0/2026 0:12:53


package rs.ac.bg.etf.pp1.ast;

public class Statement_if_else extends Statement {

    private Condition Condition;
    private StatementNonTerm StatementNonTerm;
    private ElseSeparate ElseSeparate;
    private StatementNonTerm StatementNonTerm1;

    public Statement_if_else (Condition Condition, StatementNonTerm StatementNonTerm, ElseSeparate ElseSeparate, StatementNonTerm StatementNonTerm1) {
        this.Condition=Condition;
        if(Condition!=null) Condition.setParent(this);
        this.StatementNonTerm=StatementNonTerm;
        if(StatementNonTerm!=null) StatementNonTerm.setParent(this);
        this.ElseSeparate=ElseSeparate;
        if(ElseSeparate!=null) ElseSeparate.setParent(this);
        this.StatementNonTerm1=StatementNonTerm1;
        if(StatementNonTerm1!=null) StatementNonTerm1.setParent(this);
    }

    public Condition getCondition() {
        return Condition;
    }

    public void setCondition(Condition Condition) {
        this.Condition=Condition;
    }

    public StatementNonTerm getStatementNonTerm() {
        return StatementNonTerm;
    }

    public void setStatementNonTerm(StatementNonTerm StatementNonTerm) {
        this.StatementNonTerm=StatementNonTerm;
    }

    public ElseSeparate getElseSeparate() {
        return ElseSeparate;
    }

    public void setElseSeparate(ElseSeparate ElseSeparate) {
        this.ElseSeparate=ElseSeparate;
    }

    public StatementNonTerm getStatementNonTerm1() {
        return StatementNonTerm1;
    }

    public void setStatementNonTerm1(StatementNonTerm StatementNonTerm1) {
        this.StatementNonTerm1=StatementNonTerm1;
    }

    public void accept(Visitor visitor) {
        visitor.visit(this);
    }

    public void childrenAccept(Visitor visitor) {
        if(Condition!=null) Condition.accept(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.accept(visitor);
        if(ElseSeparate!=null) ElseSeparate.accept(visitor);
        if(StatementNonTerm1!=null) StatementNonTerm1.accept(visitor);
    }

    public void traverseTopDown(Visitor visitor) {
        accept(visitor);
        if(Condition!=null) Condition.traverseTopDown(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.traverseTopDown(visitor);
        if(ElseSeparate!=null) ElseSeparate.traverseTopDown(visitor);
        if(StatementNonTerm1!=null) StatementNonTerm1.traverseTopDown(visitor);
    }

    public void traverseBottomUp(Visitor visitor) {
        if(Condition!=null) Condition.traverseBottomUp(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.traverseBottomUp(visitor);
        if(ElseSeparate!=null) ElseSeparate.traverseBottomUp(visitor);
        if(StatementNonTerm1!=null) StatementNonTerm1.traverseBottomUp(visitor);
        accept(visitor);
    }

    public String toString(String tab) {
        StringBuffer buffer=new StringBuffer();
        buffer.append(tab);
        buffer.append("Statement_if_else(\n");

        if(Condition!=null)
            buffer.append(Condition.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(StatementNonTerm!=null)
            buffer.append(StatementNonTerm.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(ElseSeparate!=null)
            buffer.append(ElseSeparate.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(StatementNonTerm1!=null)
            buffer.append(StatementNonTerm1.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        buffer.append(tab);
        buffer.append(") [Statement_if_else]");
        return buffer.toString();
    }
}
