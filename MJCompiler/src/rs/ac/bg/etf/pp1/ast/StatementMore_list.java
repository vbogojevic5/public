// generated with ast extension for cup
// version 0.8
// 23/0/2026 0:12:53


package rs.ac.bg.etf.pp1.ast;

public class StatementMore_list extends StatementMore {

    private StatementMore StatementMore;
    private StatementNonTerm StatementNonTerm;

    public StatementMore_list (StatementMore StatementMore, StatementNonTerm StatementNonTerm) {
        this.StatementMore=StatementMore;
        if(StatementMore!=null) StatementMore.setParent(this);
        this.StatementNonTerm=StatementNonTerm;
        if(StatementNonTerm!=null) StatementNonTerm.setParent(this);
    }

    public StatementMore getStatementMore() {
        return StatementMore;
    }

    public void setStatementMore(StatementMore StatementMore) {
        this.StatementMore=StatementMore;
    }

    public StatementNonTerm getStatementNonTerm() {
        return StatementNonTerm;
    }

    public void setStatementNonTerm(StatementNonTerm StatementNonTerm) {
        this.StatementNonTerm=StatementNonTerm;
    }

    public void accept(Visitor visitor) {
        visitor.visit(this);
    }

    public void childrenAccept(Visitor visitor) {
        if(StatementMore!=null) StatementMore.accept(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.accept(visitor);
    }

    public void traverseTopDown(Visitor visitor) {
        accept(visitor);
        if(StatementMore!=null) StatementMore.traverseTopDown(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.traverseTopDown(visitor);
    }

    public void traverseBottomUp(Visitor visitor) {
        if(StatementMore!=null) StatementMore.traverseBottomUp(visitor);
        if(StatementNonTerm!=null) StatementNonTerm.traverseBottomUp(visitor);
        accept(visitor);
    }

    public String toString(String tab) {
        StringBuffer buffer=new StringBuffer();
        buffer.append(tab);
        buffer.append("StatementMore_list(\n");

        if(StatementMore!=null)
            buffer.append(StatementMore.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        if(StatementNonTerm!=null)
            buffer.append(StatementNonTerm.toString("  "+tab));
        else
            buffer.append(tab+"  null");
        buffer.append("\n");

        buffer.append(tab);
        buffer.append(") [StatementMore_list]");
        return buffer.toString();
    }
}
